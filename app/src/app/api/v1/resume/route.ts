import { enforceDailyLimit } from "@/lib/phase08/server";
/**
 * /api/v1/resume — Phase 09 Resume Analyser.
 *
 * GET  -> own resumes (newest first) with each one's latest analysis.
 * POST -> analyse a resume from a PDF upload (multipart `file`) or pasted
 *         text (multipart `text` field or JSON { text }), plus optional
 *         targetRole / jobDescription. Returns the structured report and
 *         persists resume + analysis rows.
 *
 * Ownership: identity comes only from requireApiUser (session JWT);
 * client-sent user_id is rejected by the strict Zod schemas, and every
 * query is additionally filtered by user_id on top of RLS.
 *
 * Honest degradation while migration 0008 is pending: if the private
 * `resumes` storage bucket does not exist yet, the PDF is still extracted
 * and analysed, the row is inserted with its intended storage_path
 * ({user_id}/{uuid}.pdf), and the response carries `storageWarning`.
 * If the tables themselves are missing, the report is still returned
 * with `persistenceWarning` instead of failing the analysis.
 */
import { aiErrorResponse, parseJsonBody, requireApiUser } from "@/lib/ai/api-auth";
import { runAiFeature } from "@/lib/ai/service";
import { AiError } from "@/lib/ai/types";
import {
  analyseResumeDeterministic,
  buildResumeReport,
  extractPdfText,
  hasPdfMagic,
  MAX_RESUME_BYTES,
  MAX_RESUME_TEXT_CHARS,
  normaliseResumeText,
  RESUME_BUCKET,
  RESUME_FORM_FIELD_NAMES,
  resumeFieldErrors,
  resumeFormFieldsSchema,
  resumeJsonSchema,
  resumeTextProblem,
  type ResumeReport,
} from "@/lib/phase09/resume";

export const dynamic = "force-dynamic";
export const runtime = "nodejs"; // unpdf (PDF.js) needs the Node runtime

interface ResumeRow {
  id: string;
  storage_path: string;
  original_name: string;
  size_bytes: number;
  page_count: number | null;
  status: string;
  created_at: string;
  updated_at: string;
}

interface AnalysisRow {
  id: string;
  resume_id: string;
  target_role: string | null;
  report: ResumeReport;
  provider: string;
  model: string;
  created_at: string;
}

const RESUME_COLUMNS =
  "id, storage_path, original_name, size_bytes, page_count, status, created_at, updated_at";
const ANALYSIS_COLUMNS = "id, resume_id, target_role, report, provider, model, created_at";

function mapResume(row: ResumeRow) {
  return {
    id: row.id,
    originalName: row.original_name,
    sizeBytes: row.size_bytes,
    pageCount: row.page_count,
    status: row.status,
    source: row.storage_path.endsWith(".txt") ? ("text" as const) : ("pdf" as const),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapAnalysis(row: AnalysisRow) {
  return {
    id: row.id,
    resumeId: row.resume_id,
    targetRole: row.target_role,
    report: row.report,
    provider: row.provider,
    model: row.model,
    createdAt: row.created_at,
  };
}

export async function GET(request: Request) {
  try {
    const { supabase, userId } = await requireApiUser(request);
    const { data: resumes, error } = await supabase
      .from("resumes")
      .select(RESUME_COLUMNS)
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50)
      .returns<ResumeRow[]>();
    if (error) {
      // Pre-0008 the tables/grants may not exist: history is unavailable
      // but analysis itself still works. Degrade, don't 500.
      console.warn(`[resume] list unavailable (migration 0008 applied?): ${error.message}`);
      return Response.json({
        resumes: [],
        warning:
          "Resume history needs migration 0008 (resumes tables + storage bucket). You can still analyse a resume; it just will not be saved yet.",
      });
    }

    const ids = (resumes ?? []).map((row) => row.id);
    const latestByResume = new Map<string, AnalysisRow>();
    if (ids.length) {
      const { data: analyses } = await supabase
        .from("resume_analyses")
        .select(ANALYSIS_COLUMNS)
        .eq("user_id", userId)
        .in("resume_id", ids)
        .order("created_at", { ascending: false })
        .returns<AnalysisRow[]>();
      for (const analysis of analyses ?? []) {
        if (!latestByResume.has(analysis.resume_id)) {
          latestByResume.set(analysis.resume_id, analysis);
        }
      }
    }

    return Response.json({
      resumes: (resumes ?? []).map((row) => ({
        ...mapResume(row),
        latestAnalysis: latestByResume.has(row.id)
          ? mapAnalysis(latestByResume.get(row.id)!)
          : null,
      })),
    });
  } catch (error) {
    return aiErrorResponse(error);
  }
}

interface ParsedSubmission {
  file: File | null;
  text: string;
  targetRole: string;
  jobDescription: string;
}

async function parseSubmission(request: Request): Promise<ParsedSubmission> {
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    const declared = Number(request.headers.get("content-length") ?? 0);
    if (declared > 6 * 1024 * 1024)
      throw new AiError("validation", "Resume PDF must be 5 MB or smaller.", { file: "File is too large" });
    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      throw new AiError("validation", "Upload could not be read. Please try again.");
    }
    const allowed = new Set<string>(RESUME_FORM_FIELD_NAMES);
    for (const key of form.keys()) {
      if (!allowed.has(key)) {
        throw new AiError("validation", undefined, { [key]: "Unexpected field" });
      }
    }
    const textField = (name: string): string | undefined => {
      const value = form.get(name);
      if (value === null) return undefined;
      if (typeof value !== "string") {
        throw new AiError("validation", undefined, { [name]: "Must be text" });
      }
      return value;
    };
    const parsed = resumeFormFieldsSchema.safeParse({
      text: textField("text"),
      targetRole: textField("targetRole"),
      jobDescription: textField("jobDescription"),
    });
    if (!parsed.success) {
      throw new AiError("validation", undefined, resumeFieldErrors(parsed.error));
    }
    const fileValue = form.get("file");
    const file = fileValue instanceof File && fileValue.size > 0 ? fileValue : null;
    if (fileValue !== null && !(fileValue instanceof File)) {
      throw new AiError("validation", undefined, { file: "Upload a PDF file" });
    }
    return {
      file,
      text: parsed.data.text ?? "",
      targetRole: parsed.data.targetRole ?? "",
      jobDescription: parsed.data.jobDescription ?? "",
    };
  }

  if (contentType.includes("application/json")) {
    const parsed = resumeJsonSchema.safeParse(await parseJsonBody(request));
    if (!parsed.success) {
      throw new AiError("validation", undefined, resumeFieldErrors(parsed.error));
    }
    return {
      file: null,
      text: parsed.data.text,
      targetRole: parsed.data.targetRole ?? "",
      jobDescription: parsed.data.jobDescription ?? "",
    };
  }

  throw new AiError(
    "validation",
    "Send a PDF upload (multipart form) or pasted resume text (JSON).",
  );
}

function sanitiseFileName(name: string): string {
  const base = name.split(/[\\/]/).pop()?.trim() || "resume.pdf";
  return base.slice(0, 200);
}

export async function POST(request: Request) {
  try {
    const { supabase, userId } = await requireApiUser(request);
    await enforceDailyLimit(supabase, "resumes", "user_id", userId, 10, "resume analyses");
    const submission = await parseSubmission(request);
    const { file, targetRole, jobDescription } = submission;

    let resumeText = "";
    let pageCount: number | null = null;
    let originalName = "Pasted resume text";
    let sizeBytes = 0;
    let storageBytes: Uint8Array | null = null;
    let storageContentType = "text/plain";
    let truncated = false;
    const isPdf = file !== null;

    if (file) {
      originalName = sanitiseFileName(file.name);
      if (!/\.pdf$/i.test(originalName)) {
        throw new AiError("validation", undefined, {
          file: "Only PDF resumes are supported — upload a .pdf or paste the text",
        });
      }
      if (file.type && !["application/pdf", "application/x-pdf"].includes(file.type)) {
        throw new AiError("validation", undefined, {
          file: "That file does not look like a PDF — upload a .pdf or paste the text",
        });
      }
      if (file.size > MAX_RESUME_BYTES) {
        throw new AiError("validation", undefined, {
          file: "Resume PDF must be 5 MB or smaller",
        });
      }
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (!hasPdfMagic(bytes)) {
        throw new AiError("validation", undefined, {
          file: "That file is not a valid PDF (header check failed) — upload a real .pdf or paste the text",
        });
      }
      sizeBytes = bytes.byteLength;
      storageBytes = bytes;
      storageContentType = "application/pdf";

      try {
        const extracted = await extractPdfText(bytes);
        resumeText = extracted.text;
        pageCount = extracted.pageCount;
        truncated = extracted.truncated;
      } catch (extractError) {
        console.warn(
          `[resume] PDF extraction failed: ${extractError instanceof Error ? extractError.message : extractError}`,
        );
        resumeText = "";
      }

      const problem = resumeText ? resumeTextProblem(resumeText) : "unreadable";
      if (problem) {
        // Pasted text alongside the file rescues a scanned/unreadable PDF.
        const pasted = normaliseResumeText(submission.text).slice(0, MAX_RESUME_TEXT_CHARS);
        if (pasted && !resumeTextProblem(pasted)) {
          resumeText = pasted;
          pageCount = null;
        } else {
          await recordExtractionFailure({
            supabase,
            userId,
            originalName,
            sizeBytes,
            storageBytes,
          });
          throw new AiError(
            "validation",
            "We could not read text from that PDF. If it is a scanned image, paste your resume text instead — that works fully.",
            { file: "No readable text found in this PDF" },
          );
        }
      }
    } else {
      resumeText = normaliseResumeText(submission.text).slice(0, MAX_RESUME_TEXT_CHARS);
      const problem = resumeTextProblem(resumeText);
      if (problem) {
        throw new AiError("validation", problem, { text: problem });
      }
      const encoded = new TextEncoder().encode(resumeText);
      sizeBytes = encoded.byteLength;
      storageBytes = encoded;
    }

    /* Deterministic checks first — these never depend on a provider. */
    const deterministic = analyseResumeDeterministic({
      text: resumeText,
      targetRole,
      jobDescription,
      pageCount,
    });

    /* AI narrative via the Phase 07 engine (quota/metering/demo inside).
       If AI is unavailable the deterministic report still stands, with an
       honest aiWarning instead of a fabricated narrative. */
    let aiNarrative = "";
    let demo = false;
    let provider = "unavailable";
    let model = "";
    let aiWarning: string | undefined;
    try {
      const ai = await runAiFeature({
        supabase,
        userId,
        feature: "resume-feedback",
        input: {
          resumeText,
          ...(targetRole ? { targetRole } : {}),
        },
      });
      aiNarrative = ai.content;
      demo = ai.demo;
      provider = ai.provider;
      model = ai.model;
    } catch (aiError) {
      const message =
        aiError instanceof AiError ? aiError.message : "The AI provider is unavailable right now.";
      aiWarning = message;
      aiNarrative = `AI narrative unavailable for this run: ${message} The structured checks above are computed directly from your resume text.`;
    }

    const report = buildResumeReport({ deterministic, aiNarrative, demo });

    /* Persist: storage (best effort) -> resumes row -> analysis row. */
    const storagePath = `${userId}/${crypto.randomUUID()}.${isPdf ? "pdf" : "txt"}`;
    let storageStored = false;
    let storageWarning: string | undefined;
    if (storageBytes) {
      const { error: uploadError } = await supabase.storage
        .from(RESUME_BUCKET)
        .upload(storagePath, storageBytes, {
          contentType: storageContentType,
          upsert: false,
        });
      if (uploadError) {
        console.warn(`[resume] storage upload failed: ${uploadError.message}`);
        if (isPdf) {
          storageWarning =
            "Your PDF file itself could not be stored yet (the private resumes storage bucket may not be set up — migration 0008). Your analysis below is still saved, but download will be unavailable until storage is connected.";
        }
      } else {
        storageStored = true;
      }
    }

    let resume: ReturnType<typeof mapResume> | null = null;
    let analysis: ReturnType<typeof mapAnalysis> | null = null;
    let persistenceWarning: string | undefined;

    const { data: resumeRow, error: resumeError } = await supabase
      .from("resumes")
      .insert({
        user_id: userId,
        storage_path: storagePath,
        original_name: originalName,
        size_bytes: sizeBytes,
        page_count: pageCount,
        extracted_text: resumeText,
        status: "extracted",
      })
      .select(RESUME_COLUMNS)
      .single<ResumeRow>();

    if (resumeError || !resumeRow) {
      console.warn(`[resume] resume insert failed: ${resumeError?.message}`);
      persistenceWarning =
        "This analysis could not be saved to your history yet (migration 0008 may still be pending). The report below is complete — screenshot or copy it if you need it later.";
      if (storageStored) {
        await supabase.storage.from(RESUME_BUCKET).remove([storagePath]);
        storageStored = false;
      }
    } else {
      resume = mapResume(resumeRow);
      const { data: analysisRow, error: analysisError } = await supabase
        .from("resume_analyses")
        .insert({
          resume_id: resumeRow.id,
          user_id: userId,
          target_role: targetRole || null,
          report,
          provider,
          model,
        })
        .select(ANALYSIS_COLUMNS)
        .single<AnalysisRow>();
      if (analysisError || !analysisRow) {
        console.warn(`[resume] analysis insert failed: ${analysisError?.message}`);
        persistenceWarning =
          "Your resume was saved, but this analysis could not be added to your history yet (migration 0008 may still be pending). The report below is complete.";
      } else {
        analysis = mapAnalysis(analysisRow);
      }
    }

    return Response.json(
      {
        resume,
        analysis,
        report,
        targetRole: targetRole || null,
        storageStored,
        ...(storageWarning ? { storageWarning } : {}),
        ...(persistenceWarning ? { persistenceWarning } : {}),
        ...(aiWarning ? { aiWarning } : {}),
        ...(truncated
          ? {
              truncated: true,
              truncationNote: `Resume text was capped at ${MAX_RESUME_TEXT_CHARS} characters for analysis.`,
            }
          : {}),
      },
      { status: 201 },
    );
  } catch (error) {
    return aiErrorResponse(error);
  }
}

/**
 * Best-effort record of an unreadable PDF (status extraction_failed) so
 * the attempt is visible in history. Never throws: the validation error
 * to the student matters more than this bookkeeping row.
 */
async function recordExtractionFailure(args: {
  supabase: Awaited<ReturnType<typeof requireApiUser>>["supabase"];
  userId: string;
  originalName: string;
  sizeBytes: number;
  storageBytes: Uint8Array | null;
}): Promise<void> {
  try {
    const storagePath = `${args.userId}/${crypto.randomUUID()}.pdf`;
    if (args.storageBytes) {
      await args.supabase.storage.from(RESUME_BUCKET).upload(storagePath, args.storageBytes, {
        contentType: "application/pdf",
        upsert: false,
      });
    }
    await args.supabase.from("resumes").insert({
      user_id: args.userId,
      storage_path: storagePath,
      original_name: args.originalName,
      size_bytes: args.sizeBytes,
      page_count: null,
      extracted_text: null,
      status: "extraction_failed",
    });
  } catch {
    // History bookkeeping only — swallow.
  }
}
