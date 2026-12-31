"use client";

/**
 * Career Roadmap UI (Phase 09) — Concept H.
 * Generate form -> progress ring/bar -> phased milestone timeline with
 * weekly tasks, tech chips, project ideas and status toggles.
 * All server/AI text renders as React text nodes (no innerHTML), with
 * markdown markers stripped for the summary. Demo roadmaps are labelled.
 */
import * as React from "react";
import {
  Archive,
  CalendarClock,
  CheckCircle2,
  Circle,
  Loader2,
  Map as MapIcon,
  RefreshCw,
  Sparkles,
  Target,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FieldError, Input, Label } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { cn } from "@/lib/utils";
import {
  computeProgress,
  ROADMAP_DISCLAIMER,
  type ExperienceLevel,
  type MilestoneStatus,
  type MilestoneView,
  type RoadmapProgress,
  type RoadmapView,
} from "@/lib/phase09/roadmap";

interface RoadmapState {
  roadmap: RoadmapView | null;
  milestones: MilestoneView[];
  progress: RoadmapProgress;
  archived: RoadmapView[];
  disclaimer?: string;
}

class ApiError extends Error {
  readonly fields?: Record<string, string>;
  constructor(message: string, fields?: Record<string, string>) {
    super(message);
    this.fields = fields;
  }
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const data = (await res.json().catch(() => null)) as
    | (T & { error?: { message?: string; fields?: Record<string, string> } })
    | null;
  if (!res.ok || !data) {
    throw new ApiError(
      data?.error?.message ?? "Something went wrong. Please try again.",
      data?.error?.fields,
    );
  }
  return data;
}

const selectClasses =
  "min-h-12 w-full rounded-pill border border-hairline bg-card px-5 text-[15px] text-ink transition-colors outline-none hover:border-white/25 focus:border-lime/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime";

const STATUS_META: { value: MilestoneStatus; label: string }[] = [
  { value: "not_started", label: "Not started" },
  { value: "in_progress", label: "In progress" },
  { value: "done", label: "Done" },
];

/** Strip markdown markers; render as plain paragraphs (safe text nodes). */
function summaryParagraphs(summary: string): string[] {
  return summary
    .split(/\n{2,}/)
    .map((block) =>
      block
        .split("\n")
        .map((line) =>
          line
            .replace(/^#{1,6}\s+/, "")
            .replace(/^>\s?/, "")
            .replace(/^[-*]\s+/, "• ")
            .replace(/\*\*([^*]+)\*\*/g, "$1")
            .replace(/`([^`]+)`/g, "$1")
            .trim(),
        )
        .filter(Boolean)
        .join("\n"),
    )
    .filter(Boolean)
    .slice(0, 8);
}

function ProgressRing({ percent }: { percent: number }) {
  const r = 34;
  const circumference = 2 * Math.PI * r;
  return (
    <div className="relative size-24 shrink-0" role="img" aria-label={`${percent}% complete`}>
      <svg viewBox="0 0 84 84" className="size-24 -rotate-90">
        <circle cx="42" cy="42" r={r} fill="none" strokeWidth="7" className="stroke-white/10" />
        <circle
          cx="42"
          cy="42"
          r={r}
          fill="none"
          strokeWidth="7"
          strokeLinecap="round"
          className="stroke-lime transition-[stroke-dashoffset] duration-500"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - (percent / 100) * circumference}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-xl font-extrabold text-ink">
        {percent}%
      </span>
    </div>
  );
}

export function Roadmap() {
  const [state, setState] = React.useState<RoadmapState | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [generating, setGenerating] = React.useState(false);
  const [archiving, setArchiving] = React.useState(false);
  const [updatingId, setUpdatingId] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});

  const [goal, setGoal] = React.useState("");
  const [targetRole, setTargetRole] = React.useState("");
  const [experienceLevel, setExperienceLevel] = React.useState<ExperienceLevel>("student");
  const [weeklyHours, setWeeklyHours] = React.useState("8");
  const prefilled = React.useRef(false);

  const applyState = React.useCallback((next: RoadmapState) => {
    setState(next);
    if (!prefilled.current && next.roadmap) {
      prefilled.current = true;
      setGoal(next.roadmap.goal ?? "");
      setTargetRole(next.roadmap.targetRole ?? "");
      if (next.roadmap.experienceLevel) setExperienceLevel(next.roadmap.experienceLevel);
      if (next.roadmap.weeklyHours) setWeeklyHours(String(next.roadmap.weeklyHours));
    }
  }, []);

  const load = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      applyState(await api<RoadmapState>("/api/v1/roadmap"));
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Could not load your roadmap.");
    } finally {
      setLoading(false);
    }
  }, [applyState]);

  React.useEffect(() => {
    let cancelled = false;
    api<RoadmapState>("/api/v1/roadmap")
      .then((data) => {
        if (!cancelled) applyState(data);
      })
      .catch((err: unknown) => {
        if (!cancelled)
          setLoadError(err instanceof Error ? err.message : "Could not load your roadmap.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [applyState]);

  const generate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (generating) return;
    const hours = Number(weeklyHours);
    if (!Number.isInteger(hours) || hours < 1 || hours > 60) {
      setFieldErrors({ weeklyHours: "Enter weekly hours between 1 and 60." });
      return;
    }
    setGenerating(true);
    setNotice(null);
    setFieldErrors({});
    try {
      const next = await api<RoadmapState>("/api/v1/roadmap", {
        method: "POST",
        body: JSON.stringify({
          ...(goal.trim() ? { goal: goal.trim() } : {}),
          ...(targetRole.trim() ? { targetRole: targetRole.trim() } : {}),
          experienceLevel,
          weeklyHours: hours,
        }),
      });
      prefilled.current = true;
      setState(next);
      setNotice(
        state?.roadmap
          ? "New roadmap generated — your previous roadmap was archived."
          : "Your roadmap is ready. Start with milestone 1 this week.",
      );
    } catch (err) {
      if (err instanceof ApiError) {
        setNotice(err.message);
        setFieldErrors(err.fields ?? {});
      } else {
        setNotice("Something went wrong. Please try again.");
      }
    } finally {
      setGenerating(false);
    }
  };

  const archive = async () => {
    if (archiving || !state?.roadmap) return;
    setArchiving(true);
    setNotice(null);
    try {
      setState(await api<RoadmapState>("/api/v1/roadmap", { method: "DELETE" }));
      setNotice("Roadmap archived. Generate a new one whenever you are ready.");
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Could not archive the roadmap.");
    } finally {
      setArchiving(false);
    }
  };

  const setStatus = async (milestone: MilestoneView, status: MilestoneStatus) => {
    if (!state || updatingId || milestone.status === status) return;
    const previous = state;
    const milestones = state.milestones.map((m) =>
      m.id === milestone.id ? { ...m, status } : m,
    );
    // Optimistic update; rolled back if the server rejects it.
    setState({ ...state, milestones, progress: computeProgress(milestones.map((m) => m.status)) });
    setUpdatingId(milestone.id);
    setNotice(null);
    try {
      const result = await api<{ milestone: MilestoneView; progress: RoadmapProgress }>(
        `/api/v1/roadmap/items/${milestone.id}`,
        { method: "PATCH", body: JSON.stringify({ status }) },
      );
      setState((current) =>
        current
          ? {
              ...current,
              milestones: current.milestones.map((m) =>
                m.id === result.milestone.id ? result.milestone : m,
              ),
              progress: result.progress,
            }
          : current,
      );
    } catch (err) {
      setState(previous);
      setNotice(err instanceof Error ? err.message : "Could not update that milestone.");
    } finally {
      setUpdatingId(null);
    }
  };

  const roadmap = state?.roadmap ?? null;
  const milestones = state?.milestones ?? [];
  const progress = state?.progress ?? computeProgress([]);
  const totalWeeks =
    roadmap?.totalWeeks ??
    (milestones.length
      ? milestones.reduce((sum, m) => sum + (m.effortWeeks ?? 0), 0)
      : null);

  // Group milestones by phase, preserving order.
  const phases: { phase: string; items: MilestoneView[] }[] = [];
  for (const m of milestones) {
    const phase = m.phase ?? "Milestones";
    const group = phases.find((g) => g.phase === phase);
    if (group) group.items.push(m);
    else phases.push({ phase, items: [m] });
  }

  return (
    <div className="mx-auto max-w-6xl">
      <p className="eyebrow">
        <span className="text-lime" aria-hidden>
          ●
        </span>{" "}
        Career roadmap
      </p>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[clamp(36px,5vw,60px)] leading-[0.96] font-extrabold tracking-[-0.03em] uppercase">
          Your road<span className="serif-accent text-[1.05em]">map</span>
          <span
            aria-hidden
            className="ml-[0.04em] inline-block size-[0.13em] rounded-full bg-lime align-baseline"
          />
        </h1>
        {roadmap?.demo ? (
          <Badge variant="sample">Demo mode — connect a provider for live AI</Badge>
        ) : roadmap ? (
          <Badge variant="outline">
            {roadmap.provider ?? "AI"}
            {roadmap.model ? ` · ${roadmap.model}` : ""}
          </Badge>
        ) : null}
      </div>
      <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-grey">
        A phased, week-by-week plan built from your profile skills, interests and
        weekly hours — with project proof and interview preparation built in.
      </p>

      {notice ? (
        <p role="status" className="mt-6 rounded-md border border-hairline bg-card px-5 py-3.5 text-sm text-body">
          {notice}
        </p>
      ) : null}

      {/* Generate / regenerate */}
      <Card className="mt-8">
        <form onSubmit={generate} noValidate>
          <div className="flex items-center gap-2.5">
            <Sparkles className="size-5 text-lime" aria-hidden />
            <h2 className="text-lg font-semibold text-ink">
              {roadmap ? "Regenerate your roadmap" : "Build my roadmap"}
            </h2>
          </div>
          <p className="mt-1.5 text-sm text-grey">
            Leave goal/role blank to use your profile.{" "}
            {roadmap ? "Regenerating archives the current roadmap." : ""}
          </p>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <div>
              <Label htmlFor="roadmap-goal">Goal (optional)</Label>
              <Input
                id="roadmap-goal"
                value={goal}
                onChange={(e) => setGoal(e.target.value.slice(0, 500))}
                placeholder="e.g. Get a frontend internship this year"
              />
              <FieldError>{fieldErrors.goal}</FieldError>
            </div>
            <div>
              <Label htmlFor="roadmap-role">Target role (optional)</Label>
              <Input
                id="roadmap-role"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value.slice(0, 120))}
                placeholder="e.g. Frontend Developer"
              />
              <FieldError>{fieldErrors.targetRole}</FieldError>
            </div>
            <div>
              <Label htmlFor="roadmap-experience">Experience level</Label>
              <select
                id="roadmap-experience"
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}
                className={selectClasses}
              >
                <option value="student">Student</option>
                <option value="fresher">Fresher / recent graduate</option>
                <option value="experienced">Experienced</option>
              </select>
              <FieldError>{fieldErrors.experienceLevel}</FieldError>
            </div>
            <div>
              <Label htmlFor="roadmap-hours">Hours you can give each week</Label>
              <Input
                id="roadmap-hours"
                type="number"
                inputMode="numeric"
                min={1}
                max={60}
                value={weeklyHours}
                onChange={(e) => setWeeklyHours(e.target.value)}
              />
              <FieldError>{fieldErrors.weeklyHours}</FieldError>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button type="submit" variant="lime" loading={generating}>
              {roadmap ? "Regenerate roadmap" : "Build my roadmap"}
            </Button>
            {roadmap ? (
              <Button
                type="button"
                variant="ghost"
                size="plain"
                arrow={false}
                onClick={archive}
                disabled={archiving || generating}
              >
                {archiving ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : (
                  <Archive className="size-4" aria-hidden />
                )}
                Archive current
              </Button>
            ) : null}
          </div>
        </form>
      </Card>

      {/* Body states */}
      {loading ? (
        <div className="mt-8 space-y-4" aria-label="Loading your roadmap">
          <Skeleton className="h-36" />
          <Skeleton className="h-48" />
          <Skeleton className="h-48" />
        </div>
      ) : loadError ? (
        <ErrorState
          className="mt-8"
          title="Could not load your roadmap"
          description={loadError}
          action={
            <Button type="button" variant="ghost" size="plain" arrow={false} onClick={() => void load()}>
              <RefreshCw className="size-4" aria-hidden /> Try again
            </Button>
          }
        />
      ) : !roadmap ? (
        <EmptyState
          className="mt-8"
          title="No active roadmap yet"
          description="Generate one above — it uses your profile skills and interests, closes your skill gaps for the target role, and paces weekly tasks to the hours you can give."
        />
      ) : (
        <>
          {/* Progress + summary */}
          <Card className="mt-8">
            <div className="flex flex-wrap items-center gap-6">
              <ProgressRing percent={progress.percent} />
              <div className="min-w-56 flex-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <Target className="size-5 text-lime" aria-hidden />
                  <h2 className="text-xl font-semibold text-ink">{roadmap.goal}</h2>
                  {roadmap.demo ? <Badge variant="sample">Demo roadmap</Badge> : null}
                </div>
                <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-grey">
                  {roadmap.targetRole ? <span>Target: {roadmap.targetRole}</span> : null}
                  {roadmap.experienceLevel ? (
                    <span className="capitalize">{roadmap.experienceLevel}</span>
                  ) : null}
                  {roadmap.weeklyHours ? <span>~{roadmap.weeklyHours} hrs/week</span> : null}
                  {totalWeeks ? (
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarClock className="size-4" aria-hidden /> ~{totalWeeks} weeks total
                    </span>
                  ) : null}
                </p>
                <div
                  className="mt-4 h-2 overflow-hidden rounded-pill bg-white/10"
                  role="progressbar"
                  aria-valuenow={progress.percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Roadmap completion"
                >
                  <div
                    className="h-full rounded-pill bg-lime transition-[width] duration-500"
                    style={{ width: `${progress.percent}%` }}
                  />
                </div>
                <p className="mt-2.5 text-sm text-grey">
                  {progress.done} of {progress.total} milestones done
                  {progress.inProgress ? ` · ${progress.inProgress} in progress` : ""} ·{" "}
                  {progress.percent}% complete
                </p>
              </div>
            </div>
            {roadmap.summary ? (
              <div className="mt-6 space-y-3 border-t border-hairline-soft pt-5">
                {summaryParagraphs(roadmap.summary).map((paragraph, i) => (
                  <p key={i} className="text-[15px] leading-relaxed whitespace-pre-line text-body">
                    {paragraph}
                  </p>
                ))}
              </div>
            ) : null}
          </Card>

          {/* Timeline */}
          <div className="mt-10 space-y-10">
            {phases.map((group) => (
              <section key={group.phase} aria-label={group.phase}>
                <h3 className="eyebrow !text-lime">{group.phase}</h3>
                <ol className="relative mt-5 space-y-4 border-l border-hairline pl-6 sm:pl-8">
                  {group.items.map((m) => {
                    const lines = (m.description ?? "").split("\n").filter(Boolean);
                    const intro = lines.filter((l) => !/^Week \d+:/.test(l));
                    const weeks = lines.filter((l) => /^Week \d+:/.test(l));
                    return (
                      <li key={m.id} className="relative">
                        <span
                          aria-hidden
                          className={cn(
                            "absolute top-6 -left-6 grid size-6 -translate-x-1/2 place-items-center rounded-full border bg-bg sm:-left-8",
                            m.status === "done"
                              ? "border-lime text-lime"
                              : m.status === "in_progress"
                                ? "border-lime/60 text-lime"
                                : "border-hairline text-grey",
                          )}
                        >
                          {m.status === "done" ? (
                            <CheckCircle2 className="size-4" />
                          ) : (
                            <Circle className="size-3.5" />
                          )}
                        </span>
                        <Card className={cn(m.status === "done" && "opacity-75")}>
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <p className="meta !text-grey">
                                Milestone {m.position}
                                {m.effortWeeks ? ` · ~${m.effortWeeks} week${m.effortWeeks === 1 ? "" : "s"}` : ""}
                              </p>
                              <h4 className="mt-1.5 text-lg font-semibold text-ink">{m.title}</h4>
                            </div>
                            <div
                              className="flex rounded-pill border border-hairline p-1"
                              role="group"
                              aria-label={`Status for ${m.title}`}
                            >
                              {STATUS_META.map((s) => (
                                <button
                                  key={s.value}
                                  type="button"
                                  disabled={updatingId === m.id}
                                  aria-pressed={m.status === s.value}
                                  onClick={() => void setStatus(m, s.value)}
                                  className={cn(
                                    "min-h-9 rounded-pill px-3.5 text-[13px] font-medium whitespace-nowrap transition-colors disabled:opacity-50",
                                    m.status === s.value
                                      ? s.value === "done"
                                        ? "bg-lime text-on-lime"
                                        : "bg-card-2 text-ink"
                                      : "text-grey hover:text-ink",
                                  )}
                                >
                                  {s.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          {intro.map((line, i) => (
                            <p key={i} className="mt-3 text-[15px] leading-relaxed text-body">
                              {line}
                            </p>
                          ))}

                          {weeks.length ? (
                            <ul className="mt-4 space-y-2">
                              {weeks.map((line) => {
                                const split = line.indexOf(":");
                                return (
                                  <li key={line} className="flex gap-3 text-sm leading-relaxed">
                                    <span className="shrink-0 font-mono text-[11px] tracking-[0.08em] text-lime uppercase pt-0.5">
                                      {line.slice(0, split)}
                                    </span>
                                    <span className="text-body">{line.slice(split + 1).trim()}</span>
                                  </li>
                                );
                              })}
                            </ul>
                          ) : null}

                          {m.skills.length ? (
                            <div className="mt-4 flex flex-wrap gap-2">
                              {m.skills.map((skill) => (
                                <Badge key={skill} variant="chip">
                                  {skill}
                                </Badge>
                              ))}
                            </div>
                          ) : null}

                          {m.projectIdea ? (
                            <p className="mt-4 rounded-md border border-lime/25 bg-lime/[0.04] px-4 py-3 text-sm leading-relaxed text-body">
                              <span className="font-semibold text-lime">Project: </span>
                              {m.projectIdea}
                            </p>
                          ) : null}
                        </Card>
                      </li>
                    );
                  })}
                </ol>
              </section>
            ))}
          </div>
        </>
      )}

      {/* Archived */}
      {state && state.archived.length ? (
        <section className="mt-12" aria-label="Archived roadmaps">
          <h3 className="eyebrow">Archived roadmaps</h3>
          <ul className="mt-4 divide-y divide-hairline-soft rounded-md border border-hairline-soft bg-card">
            {state.archived.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-4">
                <span className="flex items-center gap-2.5 text-[15px] text-body">
                  <MapIcon className="size-4 text-grey" aria-hidden />
                  {r.goal}
                  {r.demo ? <Badge variant="sample">Demo</Badge> : null}
                </span>
                <span className="text-sm text-grey">
                  {r.targetRole ? `${r.targetRole} · ` : ""}
                  {new Date(r.createdAt).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <p className="mt-10 border-t border-hairline-soft pt-5 text-[13px] leading-relaxed text-grey">
        {state?.disclaimer ?? ROADMAP_DISCLAIMER}
      </p>
    </div>
  );
}
