import { requireUuid } from "@/lib/phase08/server";
/**
 * /api/v1/resume/[id] — one own resume.
 *
 * GET    -> resume + all its analyses (newest first) + extracted text.
 *           ?download=1 -> { downloadUrl } signed URL valid 60 seconds.
 * DELETE -> removes the storage object (best effort — the bucket may not
 *           exist yet pre-0008), its analyses, and the resume row.
 *
 * Ownership is enforced twice: RLS and the explicit user_id filter.
 * Another student's id (or a malformed id) returns 404, no existence leak.
 */
import { aiErrorResponse, requireApiUser } from "@/lib/ai/api-auth";
import { AiError } from "@/lib/ai/types";
import { RESUME_BUCKET, resumeIdSchema, type ResumeReport } from "@/lib/phase09/resume";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

interface ResumeRow {
  id: string;
  storage_path: string;
  original_name: string;
  size_bytes: number;
  page_count: number | null;
  extracted_text: string | null;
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

const NOT_FOUND = "That resume was not found.";

async function fetchOwnResume(
  supabase: Awaited<ReturnType<typeof requireApiUser>>["supabase"],
  userId: string,
  id: string,
): Promise<ResumeRow> {
  if (!resumeIdSchema.safeParse(id).success) throw new AiError("not_found", NOT_FOUND);
  const { data, error } = await supabase
    .from("resumes")
    .select(
      "id, storage_path, original_name, size_bytes, page_count, extracted_text, status, created_at, updated_at",
    )
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle<ResumeRow>();
  if (error) {
    console.warn(`[resume] fetch failed: ${error.message}`);
    throw new AiError("not_found", NOT_FOUND);
  }
  if (!data) throw new AiError("not_found", NOT_FOUND);
  return data;
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { supabase, userId } = await requireApiUser(request);
    const { id } = await params;
    requireUuid(id, "Resume");
    const resume = await fetchOwnResume(supabase, userId, id);

    if (new URL(request.url).searchParams.get("download") === "1") {
      const { data, error } = await supabase.storage
        .from(RESUME_BUCKET)
        .createSignedUrl(resume.storage_path, 60);
      if (error || !data?.signedUrl) {
        console.warn(`[resume] signed URL failed: ${error?.message}`);
        throw new AiError(
          "provider_unavailable",
          "The stored file is not available for download yet (storage may still be pending migration 0008). Your analysis and extracted text remain in your account.",
        );
      }
      return Response.json({
        downloadUrl: data.signedUrl,
        expiresInSeconds: 60,
        originalName: resume.original_name,
      });
    }

    const { data: analyses } = await supabase
      .from("resume_analyses")
      .select("id, resume_id, target_role, report, provider, model, created_at")
      .eq("resume_id", id)
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .returns<AnalysisRow[]>();

    return Response.json({
      resume: {
        id: resume.id,
        originalName: resume.original_name,
        sizeBytes: resume.size_bytes,
        pageCount: resume.page_count,
        status: resume.status,
        source: resume.storage_path.endsWith(".txt") ? "text" : "pdf",
        extractedText: resume.extracted_text,
        createdAt: resume.created_at,
        updatedAt: resume.updated_at,
      },
      analyses: (analyses ?? []).map((row) => ({
        id: row.id,
        resumeId: row.resume_id,
        targetRole: row.target_role,
        report: row.report,
        provider: row.provider,
        model: row.model,
        createdAt: row.created_at,
      })),
    });
  } catch (error) {
    return aiErrorResponse(error);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { supabase, userId } = await requireApiUser(request);
    const { id } = await params;
    requireUuid(id, "Resume");
    const resume = await fetchOwnResume(supabase, userId, id);

    // Storage first, best effort: pre-0008 the bucket/object may not
    // exist, and that must not block deleting the account rows.
    const { error: removeError } = await supabase.storage
      .from(RESUME_BUCKET)
      .remove([resume.storage_path]);
    if (removeError) {
      console.warn(`[resume] storage remove failed: ${removeError.message}`);
    }

    // Analyses explicitly (FK cascade is not assumed), then the resume.
    const { error: analysesError } = await supabase
      .from("resume_analyses")
      .delete()
      .eq("resume_id", id)
      .eq("user_id", userId);
    if (analysesError) throw analysesError;

    const { error: deleteError } = await supabase
      .from("resumes")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);
    if (deleteError) throw deleteError;

    return Response.json({ deleted: true, id });
  } catch (error) {
    return aiErrorResponse(error);
  }
}
