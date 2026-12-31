"use client";

/**
 * Phase 09 Resume Analyser UI.
 *
 * Client fetch only against /api/v1/resume (session cookie auth; no ids
 * are ever sent except the resume id in the URL for detail/delete, which
 * the server re-checks against the signed-in user). All report text —
 * including the AI narrative — renders as React text nodes /
 * MarkdownLite; dangerouslySetInnerHTML is never used.
 */
import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  History,
  Loader2,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
  XCircle,
} from "lucide-react";
import { MarkdownLite } from "@/components/ai/markdown-lite";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardEyebrow, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { cn } from "@/lib/utils";
import type { ResumeReport, ResumeSectionKey } from "@/lib/phase09/resume";

const MAX_BYTES = 5 * 1024 * 1024;
const DEMO_BADGE_TEXT = "Demo mode — connect a provider for live AI";

interface ResumeSummary {
  id: string;
  originalName: string;
  sizeBytes: number;
  pageCount: number | null;
  status: string;
  source: "pdf" | "text";
  createdAt: string;
  updatedAt: string;
}

interface AnalysisSummary {
  id: string;
  resumeId: string;
  targetRole: string | null;
  report: ResumeReport;
  provider: string;
  model: string;
  createdAt: string;
}

interface HistoryItem extends ResumeSummary {
  latestAnalysis: AnalysisSummary | null;
}

interface AnalyseResponse {
  resume: ResumeSummary | null;
  analysis: AnalysisSummary | null;
  report: ResumeReport;
  targetRole: string | null;
  storageStored: boolean;
  storageWarning?: string;
  persistenceWarning?: string;
  aiWarning?: string;
  truncated?: boolean;
  truncationNote?: string;
}

interface ApiErrorBody {
  error?: { code: string; message: string; fields?: Record<string, string> };
}

class ResumeClientError extends Error {
  readonly fields?: Record<string, string>;
  constructor(message: string, fields?: Record<string, string>) {
    super(message);
    this.fields = fields;
  }
}

async function resumeFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, init);
  const payload = (await response.json().catch(() => null)) as (T & ApiErrorBody) | null;
  if (!response.ok || !payload) {
    throw new ResumeClientError(
      payload?.error?.message ?? "Something went wrong. Please try again.",
      payload?.error?.fields,
    );
  }
  return payload;
}

const textareaClasses =
  "w-full resize-y rounded-md border border-hairline bg-card px-5 py-3.5 text-[15px] leading-relaxed text-ink transition-colors outline-none placeholder:text-grey-2 hover:border-white/25 focus:border-lime/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

const SECTION_LABELS: Record<ResumeSectionKey, string> = {
  contact: "Contact",
  education: "Education",
  skills: "Skills",
  projects: "Projects",
  experience: "Experience",
  certifications: "Certifications",
};

export function ResumeAnalyser() {
  const [file, setFile] = React.useState<File | null>(null);
  const [dragging, setDragging] = React.useState(false);
  const [pasteText, setPasteText] = React.useState("");
  const [targetRole, setTargetRole] = React.useState("");
  const [jobDescription, setJobDescription] = React.useState("");
  const [running, setRunning] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [result, setResult] = React.useState<AnalyseResponse | null>(null);
  const [viewing, setViewing] = React.useState<{
    resume: ResumeSummary;
    analysis: AnalysisSummary;
  } | null>(null);

  const [history, setHistory] = React.useState<HistoryItem[] | null>(null);
  const [historyWarning, setHistoryWarning] = React.useState<string | null>(null);
  const [historyError, setHistoryError] = React.useState<string | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const reportRef = React.useRef<HTMLDivElement>(null);

  const loadHistory = React.useCallback(async () => {
    try {
      const data = await resumeFetch<{ resumes: HistoryItem[]; warning?: string }>(
        "/api/v1/resume",
      );
      setHistoryError(null);
      setHistory(data.resumes);
      setHistoryWarning(data.warning ?? null);
    } catch (err) {
      setHistory([]);
      setHistoryError(err instanceof Error ? err.message : "Could not load your resume history.");
    }
  }, []);

  React.useEffect(() => {
    const timer = setTimeout(() => void loadHistory(), 0);
    return () => clearTimeout(timer);
  }, [loadHistory]);

  const pickFile = (candidate: File | null) => {
    setFieldErrors((prev) => ({ ...prev, file: "" }));
    if (!candidate) {
      setFile(null);
      return;
    }
    if (!/\.pdf$/i.test(candidate.name)) {
      setFieldErrors((prev) => ({
        ...prev,
        file: "Only PDF resumes are supported — or paste the text below.",
      }));
      return;
    }
    if (candidate.size > MAX_BYTES) {
      setFieldErrors((prev) => ({ ...prev, file: "Resume PDF must be 5 MB or smaller." }));
      return;
    }
    setFile(candidate);
  };

  const analyse = async (event: React.FormEvent) => {
    event.preventDefault();
    if (running) return;
    if (!file && pasteText.trim().length < 100) {
      setFieldErrors({
        text: "Upload a PDF, or paste at least a few lines of your resume text.",
      });
      return;
    }
    setRunning(true);
    setError(null);
    setFieldErrors({});
    try {
      const form = new FormData();
      if (file) form.set("file", file);
      if (pasteText.trim()) form.set("text", pasteText.trim());
      if (targetRole.trim()) form.set("targetRole", targetRole.trim());
      if (jobDescription.trim()) form.set("jobDescription", jobDescription.trim());
      const data = await resumeFetch<AnalyseResponse>("/api/v1/resume", {
        method: "POST",
        body: form,
      });
      setResult(data);
      setViewing(null);
      void loadHistory();
      requestAnimationFrame(() =>
        reportRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
    } catch (err) {
      if (err instanceof ResumeClientError) {
        setError(err.message);
        setFieldErrors(err.fields ?? {});
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setRunning(false);
    }
  };

  const openHistoryItem = async (item: HistoryItem) => {
    if (item.latestAnalysis) {
      setViewing({ resume: item, analysis: item.latestAnalysis });
      setResult(null);
      requestAnimationFrame(() =>
        reportRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
      return;
    }
    setBusyId(item.id);
    try {
      const data = await resumeFetch<{
        resume: ResumeSummary;
        analyses: AnalysisSummary[];
      }>(`/api/v1/resume/${item.id}`);
      if (data.analyses[0]) {
        setViewing({ resume: data.resume, analysis: data.analyses[0] });
        setResult(null);
      } else {
        setError(
          item.status === "extraction_failed"
            ? "That PDF could not be read, so there is no analysis for it. Paste the resume text to analyse it."
            : "No analysis saved for that resume yet.",
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open that resume.");
    } finally {
      setBusyId(null);
    }
  };

  const download = async (item: HistoryItem) => {
    setBusyId(item.id);
    try {
      const data = await resumeFetch<{ downloadUrl: string }>(
        `/api/v1/resume/${item.id}?download=1`,
      );
      window.open(data.downloadUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Download is not available yet.");
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (item: HistoryItem) => {
    setBusyId(item.id);
    try {
      await resumeFetch(`/api/v1/resume/${item.id}`, { method: "DELETE" });
      setConfirmDeleteId(null);
      if (viewing?.resume.id === item.id) setViewing(null);
      if (result?.resume?.id === item.id) setResult(null);
      void loadHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete that resume.");
    } finally {
      setBusyId(null);
    }
  };

  const activeReport = result?.report ?? viewing?.analysis.report ?? null;
  const activeMeta = result
    ? {
        title: result.resume?.originalName ?? "Resume analysis",
        targetRole: result.targetRole,
        demo: result.report.demo,
      }
    : viewing
      ? {
          title: viewing.resume.originalName,
          targetRole: viewing.analysis.targetRole,
          demo: viewing.analysis.report.demo,
        }
      : null;

  const fieldError = (name: string) =>
    fieldErrors[name] ? (
      <p role="alert" className="mt-2 text-sm text-danger">
        {fieldErrors[name]}
      </p>
    ) : null;

  return (
    <div className="mx-auto max-w-6xl">
      <p className="eyebrow">
        <span className="text-lime" aria-hidden>
          ●
        </span>{" "}
        Career tools
      </p>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[clamp(36px,5vw,60px)] leading-[0.96] font-extrabold tracking-[-0.03em] uppercase">
          Resume <span className="serif-accent text-[1.05em]">analyser</span>
          <span
            aria-hidden
            className="ml-[0.04em] inline-block size-[0.13em] rounded-full bg-lime align-baseline"
          />
        </h1>
        <p className="max-w-sm text-sm leading-relaxed text-grey">
          Upload a PDF or paste your resume. We check structure, skills and quantified impact — and
          how well you match a job description.
        </p>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        {/* ------------------------------------------------ form */}
        <Card className="h-fit">
          <CardEyebrow>New analysis</CardEyebrow>
          <CardTitle className="mt-3">Check your resume</CardTitle>
          <CardDescription className="mt-2">
            Your resume stays private in your account. Only you can see, download or delete it.
          </CardDescription>

          <form onSubmit={analyse} className="mt-7 space-y-6" noValidate>
            <div>
              <Label htmlFor="resume-file">Resume PDF (max 5 MB)</Label>
              <div
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragging(false);
                  pickFile(event.dataTransfer.files?.[0] ?? null);
                }}
                className={cn(
                  "rounded-md border border-dashed px-6 py-8 text-center transition-colors",
                  dragging
                    ? "border-lime/70 bg-lime/[0.05]"
                    : "border-hairline hover:border-white/30",
                )}
              >
                <input
                  ref={fileInputRef}
                  id="resume-file"
                  type="file"
                  accept="application/pdf,.pdf"
                  className="sr-only"
                  onChange={(event) => pickFile(event.target.files?.[0] ?? null)}
                />
                {file ? (
                  <div className="flex flex-col items-center gap-2">
                    <FileText className="size-7 text-lime" aria-hidden />
                    <p className="max-w-full truncate text-[15px] font-medium text-ink">
                      {file.name}
                    </p>
                    <p className="text-sm text-grey">{formatBytes(file.size)} · PDF</p>
                    <button
                      type="button"
                      onClick={() => {
                        pickFile(null);
                        if (fileInputRef.current) fileInputRef.current.value = "";
                      }}
                      className="mt-1 inline-flex min-h-9 items-center gap-1.5 rounded-pill border border-hairline px-4 text-sm text-body transition-colors hover:border-white/40 hover:text-ink"
                    >
                      <X className="size-4" aria-hidden /> Remove
                    </button>
                  </div>
                ) : (
                  <label
                    htmlFor="resume-file"
                    className="flex cursor-pointer flex-col items-center gap-2"
                  >
                    <UploadCloud className="size-7 text-grey" aria-hidden />
                    <span className="text-[15px] font-medium text-ink">
                      Drop your resume PDF here, or tap to browse
                    </span>
                    <span className="text-sm text-grey">
                      Text-based PDFs work best — scanned images cannot be read.
                    </span>
                  </label>
                )}
              </div>
              {fieldError("file")}
            </div>

            <div>
              <Label htmlFor="resume-text">
                Or paste your resume text{file ? " (optional fallback)" : ""}
              </Label>
              <textarea
                id="resume-text"
                value={pasteText}
                onChange={(event) => setPasteText(event.target.value.slice(0, 30_000))}
                rows={7}
                placeholder="Paste the full text of your resume — headings, skills, projects, education…"
                className={textareaClasses}
              />
              <p className="mt-2 text-sm text-grey-2">
                {pasteText.trim().length.toLocaleString("en-IN")} / 30,000 characters
              </p>
              {fieldError("text")}
            </div>

            <div>
              <Label htmlFor="resume-role">Target role (optional)</Label>
              <Input
                id="resume-role"
                value={targetRole}
                onChange={(event) => setTargetRole(event.target.value.slice(0, 120))}
                placeholder="e.g. Frontend Developer"
              />
              {fieldError("targetRole")}
            </div>

            <div>
              <Label htmlFor="resume-jd">Job description (optional — for keyword match)</Label>
              <textarea
                id="resume-jd"
                value={jobDescription}
                onChange={(event) => setJobDescription(event.target.value.slice(0, 8_000))}
                rows={5}
                placeholder="Paste the job description you are applying to and we will measure keyword overlap."
                className={textareaClasses}
              />
              {fieldError("jobDescription")}
            </div>

            {error ? (
              <div
                role="alert"
                className="flex gap-3 rounded-md border border-danger/30 bg-danger/[0.04] px-5 py-4 text-sm leading-relaxed text-body"
              >
                <AlertTriangle className="mt-0.5 size-5 shrink-0 text-danger" aria-hidden />
                <span>{error}</span>
              </div>
            ) : null}

            <Button type="submit" variant="lime" loading={running} className="w-full sm:w-auto">
              {running ? "Analysing your resume…" : "Analyse my resume"}
            </Button>
            {running ? (
              <p aria-live="polite" className="flex items-center gap-2 text-sm text-grey">
                <Loader2 className="size-4 animate-spin" aria-hidden />
                Reading your resume, running checks and asking the AI for feedback…
              </p>
            ) : null}
          </form>
        </Card>

        {/* ------------------------------------------------ history */}
        <Card className="h-fit">
          <CardEyebrow>
            <History className="mr-1.5 inline size-3.5 align-[-2px]" aria-hidden />
            Your resumes
          </CardEyebrow>
          <CardTitle className="mt-3">History</CardTitle>
          <CardDescription className="mt-2">
            Previous uploads and analyses, newest first. Private to your account.
          </CardDescription>

          <div className="mt-6">
            {history === null ? (
              <div className="space-y-3" aria-label="Loading resume history">
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-20 w-full" />
              </div>
            ) : historyError ? (
              <ErrorState
                title="History could not load"
                description={historyError}
                action={
                  <Button
                    type="button"
                    variant="ghost"
                    size="plain"
                    arrow={false}
                    onClick={() => void loadHistory()}
                  >
                    Try again
                  </Button>
                }
              />
            ) : history.length === 0 ? (
              <EmptyState
                title="No resumes yet"
                description={
                  historyWarning ??
                  "Analyse your first resume and it will appear here with its score and report."
                }
              />
            ) : (
              <>
                {historyWarning ? (
                  <p className="mb-4 rounded-md border border-unverified/30 bg-unverified/[0.05] px-4 py-3 text-sm leading-relaxed text-body">
                    {historyWarning}
                  </p>
                ) : null}
                <ul className="divide-y divide-hairline-soft">
                  {history.map((item) => (
                    <li key={item.id} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => void openHistoryItem(item)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <span className="block truncate text-[15px] font-medium text-ink">
                            {item.originalName}
                          </span>
                          <span className="mt-1 block text-sm text-grey">
                            {formatDate(item.createdAt)} · {formatBytes(item.sizeBytes)}
                            {item.pageCount
                              ? ` · ${item.pageCount} page${item.pageCount === 1 ? "" : "s"}`
                              : ""}
                            {item.source === "text" ? " · pasted text" : ""}
                            {item.latestAnalysis?.targetRole
                              ? ` · ${item.latestAnalysis.targetRole}`
                              : ""}
                          </span>
                          {item.status === "extraction_failed" ? (
                            <span className="mt-1.5 block text-sm text-unverified">
                              Could not be read — paste the text to analyse it.
                            </span>
                          ) : null}
                        </button>
                        {item.latestAnalysis ? (
                          <span className="shrink-0 rounded-pill border border-lime/40 px-3 py-1 font-mono text-xs text-lime">
                            {item.latestAnalysis.report.atsEstimate}/100
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => void download(item)}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-pill border border-hairline px-3.5 text-sm text-body transition-colors hover:border-white/40 hover:text-ink disabled:opacity-50"
                        >
                          <Download className="size-4" aria-hidden /> Download
                        </button>
                        {confirmDeleteId === item.id ? (
                          <>
                            <button
                              type="button"
                              disabled={busyId === item.id}
                              onClick={() => void remove(item)}
                              className="inline-flex min-h-9 items-center gap-1.5 rounded-pill border border-danger/50 px-3.5 text-sm text-danger transition-colors hover:bg-danger/10 disabled:opacity-50"
                            >
                              {busyId === item.id ? (
                                <Loader2 className="size-4 animate-spin" aria-hidden />
                              ) : (
                                <Trash2 className="size-4" aria-hidden />
                              )}
                              Confirm delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="inline-flex min-h-9 items-center rounded-pill border border-hairline px-3.5 text-sm text-body transition-colors hover:border-white/40 hover:text-ink"
                            >
                              Keep
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-pill border border-hairline px-3.5 text-sm text-body transition-colors hover:border-danger/50 hover:text-danger"
                          >
                            <Trash2 className="size-4" aria-hidden /> Delete
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </Card>
      </div>

      {/* ------------------------------------------------ report */}
      {activeReport && activeMeta ? (
        <div ref={reportRef} className="mt-6 scroll-mt-24">
          <ReportView
            report={activeReport}
            title={activeMeta.title}
            targetRole={activeMeta.targetRole}
            warnings={
              result
                ? [result.storageWarning, result.persistenceWarning, result.truncationNote].filter(
                    (warning): warning is string => Boolean(warning),
                  )
                : []
            }
          />
        </div>
      ) : null}
    </div>
  );
}

function ReportView({
  report,
  title,
  targetRole,
  warnings,
}: {
  report: ResumeReport;
  title: string;
  targetRole: string | null;
  warnings: string[];
}) {
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="min-w-0">
          <CardEyebrow>Analysis report</CardEyebrow>
          <CardTitle className="mt-3 truncate text-2xl">{title}</CardTitle>
          <p className="mt-2 text-sm text-grey">
            {targetRole ? `Target role: ${targetRole} · ` : ""}
            {report.wordCount.toLocaleString("en-IN")} words · {report.totalBullets} bullets ·{" "}
            {report.quantifiedBullets} quantified
          </p>
          {report.demo ? (
            <Badge variant="sample" className="mt-3">
              {DEMO_BADGE_TEXT}
            </Badge>
          ) : null}
        </div>
        <div className="text-right">
          <p className="text-[64px] leading-none font-extrabold tracking-[-0.03em] text-ink">
            {report.atsEstimate}
            <span className="text-2xl font-semibold text-grey">/100</span>
          </p>
          <p className="mt-2 font-mono text-[11px] tracking-[0.14em] text-lime uppercase">
            ATS estimate · {report.atsLabel}
          </p>
        </div>
      </div>

      <p className="mt-5 rounded-md border border-hairline-soft bg-white/[0.03] px-4 py-3 text-sm leading-relaxed text-grey">
        {report.disclaimer}. The score is a transparent checklist of structure, skills, quantified
        impact and keyword match — use it to improve, not as a promise about any company&apos;s
        process.
      </p>

      {warnings.map((warning) => (
        <p
          key={warning}
          role="alert"
          className="mt-4 flex gap-3 rounded-md border border-unverified/30 bg-unverified/[0.05] px-4 py-3 text-sm leading-relaxed text-body"
        >
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-unverified" aria-hidden />
          <span>{warning}</span>
        </p>
      ))}

      {/* Score breakdown */}
      <div className="mt-8 grid gap-x-8 gap-y-4 sm:grid-cols-2">
        {report.scoreBreakdown.map((part) => (
          <div key={part.label}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="text-body">{part.label}</span>
              <span className="font-mono text-xs text-grey">
                {part.points}/{part.maxPoints}
              </span>
            </div>
            <div
              className="mt-2 h-1.5 overflow-hidden rounded-pill bg-white/[0.08]"
              role="img"
              aria-label={`${part.label}: ${part.points} of ${part.maxPoints} points`}
            >
              <div
                className="h-full rounded-pill bg-lime"
                style={{
                  width: `${part.maxPoints ? Math.round((part.points / part.maxPoints) * 100) : 0}%`,
                }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Sections */}
      <h3 className="mt-10 text-lg font-semibold text-ink">Sections</h3>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {(
          Object.entries(report.sections) as [
            ResumeSectionKey,
            { present: boolean; detail: string },
          ][]
        ).map(([key, check]) => (
          <li
            key={key}
            className="rounded-md border border-hairline-soft bg-white/[0.02] px-4 py-3.5"
          >
            <p className="flex items-center gap-2 text-[15px] font-medium text-ink">
              {check.present ? (
                <CheckCircle2 className="size-4.5 shrink-0 text-lime" aria-hidden />
              ) : (
                <XCircle className="size-4.5 shrink-0 text-danger" aria-hidden />
              )}
              {SECTION_LABELS[key]}
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-grey">{check.detail}</p>
          </li>
        ))}
      </ul>

      {/* JD match */}
      {report.jdMatch.provided ? (
        <div className="mt-10">
          <h3 className="text-lg font-semibold text-ink">
            Job-description match
            {report.jdMatch.matchPercent != null ? (
              <span className="ml-3 font-mono text-sm text-lime">
                {report.jdMatch.matchPercent}% of {report.jdMatch.totalKeywords} keywords
              </span>
            ) : null}
          </h3>
          {report.jdMatch.matchedKeywords.length ? (
            <p className="mt-3 text-sm leading-relaxed text-grey">
              Matched: {report.jdMatch.matchedKeywords.join(", ")}
            </p>
          ) : null}
          {report.jdMatch.missingKeywords.length ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {report.jdMatch.missingKeywords.map((keyword) => (
                <Badge key={keyword} variant="unverified">
                  Missing: {keyword}
                </Badge>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Strengths / weaknesses */}
      <div className="mt-10 grid gap-8 md:grid-cols-2">
        <ReportList title="Strengths" items={report.strengths} tone="lime" />
        <ReportList title="Weaknesses" items={report.weaknesses} tone="danger" />
      </div>

      <div className="mt-10">
        <ReportList title="Top improvements" items={report.improvements} tone="lime" ordered />
      </div>

      {/* Skills */}
      <div className="mt-10 grid gap-8 md:grid-cols-2">
        <div>
          <h3 className="text-lg font-semibold text-ink">Skills detected</h3>
          {report.detectedSkills.length ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {report.detectedSkills.map((skill) => (
                <Badge key={skill} variant="chip">
                  {skill}
                </Badge>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-sm text-grey">
              No known skills detected — name your tools and technologies explicitly.
            </p>
          )}
        </div>
        <div>
          <h3 className="text-lg font-semibold text-ink">Missing skills to build</h3>
          {report.missingSkills.length ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {report.missingSkills.map((skill) => (
                <Badge key={skill} variant="unverified">
                  {skill}
                </Badge>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-sm text-grey">
              No obvious gaps for this target — deepen proof with projects.
            </p>
          )}
          <p className="mt-3 text-sm leading-relaxed text-grey">
            Only add a skill to your resume once you have genuinely used it.
          </p>
        </div>
      </div>

      <div className="mt-10">
        <ReportList title="Suggested projects" items={report.suggestedProjects} tone="lime" />
      </div>

      {(report.missingInfo.length > 0 || report.formattingIssues.length > 0) && (
        <div className="mt-10 grid gap-8 md:grid-cols-2">
          {report.missingInfo.length ? (
            <ReportList title="Missing information" items={report.missingInfo} tone="danger" />
          ) : null}
          {report.formattingIssues.length ? (
            <ReportList title="Formatting checks" items={report.formattingIssues} tone="danger" />
          ) : null}
        </div>
      )}

      {/* AI narrative */}
      <div className="mt-12 border-t border-hairline-soft pt-8">
        <h3 className="flex items-center gap-2 text-lg font-semibold text-ink">
          <Sparkles className="size-5 text-lime" aria-hidden />
          AI feedback
          {report.demo ? <Badge variant="sample">Demo sample</Badge> : null}
        </h3>
        <div className="mt-4">
          <MarkdownLite content={report.aiNarrative} />
        </div>
      </div>
    </Card>
  );
}

function ReportList({
  title,
  items,
  tone,
  ordered = false,
}: {
  title: string;
  items: string[];
  tone: "lime" | "danger";
  ordered?: boolean;
}) {
  const ListTag = ordered ? "ol" : "ul";
  return (
    <div>
      <h3 className="text-lg font-semibold text-ink">{title}</h3>
      <ListTag className={cn("mt-3 space-y-2.5", ordered && "list-decimal pl-6")}>
        {items.map((item, index) => (
          <li
            key={`${index}-${item.slice(0, 24)}`}
            className={cn("text-[15px] leading-relaxed text-body", !ordered && "flex gap-2.5")}
          >
            {!ordered ? (
              <span
                aria-hidden
                className={cn(
                  "mt-[9px] size-1.5 shrink-0 rounded-full",
                  tone === "lime" ? "bg-lime" : "bg-danger",
                )}
              />
            ) : null}
            <span>{item}</span>
          </li>
        ))}
      </ListTag>
    </div>
  );
}
