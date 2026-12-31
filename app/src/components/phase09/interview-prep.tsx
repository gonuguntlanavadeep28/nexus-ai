"use client";

/**
 * Phase 09 AI Interview Preparation UI (/interviews).
 * Topic grid -> difficulty/role/mode -> question-by-question answering ->
 * rubric evaluation (bars + explanations + model points) -> session
 * report, plus history and per-topic progress. All server/AI text is
 * rendered as React text nodes only (no HTML injection). Scores are
 * labelled AI-assessed estimates; no code is executed — coding answers
 * are assessed as text.
 */
import * as React from "react";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  History,
  Loader2,
  Play,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { cn } from "@/lib/utils";
import { aiFetch, AiClientError } from "@/components/ai/ai-client";
import type {
  InterviewDifficulty,
  InterviewFeedback,
  InterviewMode,
  InterviewTopic,
  RubricCriterion,
  SessionReport,
  TopicProgress,
} from "@/lib/phase09/interview";

// Mirrors src/lib/phase09/interview.ts (kept local so the curated bank
// with model points is never shipped to the browser before answering).
const TOPICS: InterviewTopic[] = [
  "Python",
  "Java",
  "SQL",
  "DBMS",
  "Operating Systems",
  "Computer Networks",
  "Data Structures",
  "Machine Learning",
  "Deep Learning",
  "Generative AI",
  "HR",
];
const DIFFICULTIES: { value: InterviewDifficulty; label: string }[] = [
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
];
const MODES: { value: InterviewMode; label: string; hint: string }[] = [
  { value: "practice", label: "Practice", hint: "Feedback after every answer" },
  { value: "mock", label: "Mock", hint: "Interview-style run, same feedback" },
  { value: "coding", label: "Coding", hint: "Explain code as text — nothing is executed" },
];
const CRITERIA: { key: RubricCriterion; label: string }[] = [
  { key: "correctness", label: "Correctness" },
  { key: "depth", label: "Depth" },
  { key: "examples", label: "Examples & evidence" },
  { key: "communication", label: "Communication" },
];
const SCORE_LABEL = "AI-assessed estimate — not an official score";
const MAX_ANSWER_CHARS = 6000;

interface SessionSummary {
  totalQuestions: number;
  answeredCount: number;
  averageScore: number | null;
}
interface SessionItem {
  id: string;
  mode: string;
  targetRole: string | null;
  topic: string | null;
  difficulty: string | null;
  status: string;
  report: SessionReport | null;
  startedAt: string;
  completedAt: string | null;
  answers?: QuestionItem[];
  summary?: SessionSummary;
}
interface QuestionItem {
  id: string;
  sessionId: string;
  questionText: string;
  answerText: string | null;
  feedback: InterviewFeedback | null;
  score: number | null;
  createdAt: string;
}
interface ListResponse {
  sessions: SessionItem[];
  progressByTopic: TopicProgress[];
}
interface StartResponse {
  session: SessionItem;
  questions: QuestionItem[];
  source: "ai" | "bank" | "mixed";
  demo: boolean;
}
interface AnswerResponse {
  answer: QuestionItem;
  feedback: InterviewFeedback;
  session: SessionItem;
  report: SessionReport | null;
  progress: SessionSummary;
  demo: boolean;
}
interface DetailResponse {
  session: SessionItem;
  questions: QuestionItem[];
  summary: SessionSummary;
}

const textareaClasses =
  "w-full resize-y rounded-md border border-hairline bg-card px-5 py-3.5 text-[15px] leading-relaxed text-ink transition-colors outline-none placeholder:text-grey-2 hover:border-white/25 focus:border-lime/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime disabled:opacity-50";

function ScoreBar({ label, score }: { label: string; score: number | null }) {
  const value = score == null ? 0 : Math.min(100, Math.max(0, score));
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium text-ink">{label}</span>
        <span className="font-mono text-sm text-lime">
          {score == null ? "—" : `${Math.round(score)}/100`}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={Math.round(value)}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-1.5 h-2 overflow-hidden rounded-pill bg-white/[0.07]"
      >
        <div
          className="h-full rounded-pill bg-lime transition-[width] duration-500"
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

function FeedbackPanel({ feedback }: { feedback: InterviewFeedback }) {
  return (
    <section
      aria-label="Answer evaluation"
      className="mt-6 rounded-md border border-lime/25 bg-lime/[0.03] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center gap-3">
        <CheckCircle2 className="size-5 text-lime" aria-hidden />
        <h3 className="text-lg font-semibold text-ink">
          Overall {Math.round(feedback.overallScore)}/100
        </h3>
        <Badge variant="sample">{feedback.demo ? "Demo rubric" : "AI evaluated"}</Badge>
      </div>
      <p className="mt-1 text-xs text-grey">{SCORE_LABEL}</p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {CRITERIA.map(({ key, label }) => (
          <div key={key}>
            <ScoreBar label={label} score={feedback.criteria[key]?.score ?? null} />
            <p className="mt-1.5 text-sm leading-relaxed text-grey">
              {feedback.criteria[key]?.explanation}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <div>
          <h4 className="meta !text-lime">What worked</h4>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-body">
            {feedback.strengths.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="meta !text-lime">Improve next</h4>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-body">
            {feedback.improvements.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-6">
        <h4 className="meta !text-lime">Model points</h4>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-body">
          {feedback.modelPoints.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      </div>

      {feedback.narrative ? (
        <div className="mt-6 border-t border-hairline-soft pt-5">
          <h4 className="meta !text-lime">
            {feedback.narrativeSource === "ai" ? "AI feedback" : "Rubric feedback"}
          </h4>
          <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap text-body">
            {feedback.narrative}
          </p>
        </div>
      ) : null}
    </section>
  );
}

export function InterviewPrep() {
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [sessions, setSessions] = React.useState<SessionItem[]>([]);
  const [progress, setProgress] = React.useState<TopicProgress[]>([]);

  const [topic, setTopic] = React.useState<InterviewTopic>("Python");
  const [difficulty, setDifficulty] = React.useState<InterviewDifficulty>("medium");
  const [mode, setMode] = React.useState<InterviewMode>("practice");
  const [targetRole, setTargetRole] = React.useState("");
  const [count, setCount] = React.useState(5);
  const [starting, setStarting] = React.useState(false);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [demoNote, setDemoNote] = React.useState<string | null>(null);

  const [active, setActive] = React.useState<SessionItem | null>(null);
  const [questions, setQuestions] = React.useState<QuestionItem[]>([]);
  const [index, setIndex] = React.useState(0);
  const [draft, setDraft] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [report, setReport] = React.useState<SessionReport | null>(null);
  const [showReport, setShowReport] = React.useState(false);

  const refresh = React.useCallback(async () => {
    const data = await aiFetch<ListResponse>("/api/v1/interviews");
    setSessions(data.sessions);
    setProgress(data.progressByTopic);
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await aiFetch<ListResponse>("/api/v1/interviews");
        if (cancelled) return;
        setSessions(data.sessions);
        setProgress(data.progressByTopic);
      } catch (error) {
        if (!cancelled)
          setLoadError(
            error instanceof AiClientError
              ? error.message
              : "Could not load your interview history.",
          );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const progressFor = (name: string) => progress.find((p) => p.topic === name);
  const practised = progress.filter((p) => p.sessions > 0);
  const current = questions[index] ?? null;
  const answeredCount = questions.filter((q) => q.answerText != null).length;

  async function start() {
    setStarting(true);
    setActionError(null);
    try {
      const data = await aiFetch<StartResponse>("/api/v1/interviews", {
        method: "POST",
        body: JSON.stringify({
          action: "start",
          topic,
          difficulty,
          mode,
          count,
          ...(targetRole.trim() ? { targetRole: targetRole.trim() } : {}),
        }),
      });
      setActive(data.session);
      setQuestions(data.questions);
      setIndex(0);
      setDraft("");
      setReport(null);
      setShowReport(false);
      setDemoNote(
        data.demo
          ? "Demo mode — curated question bank and rubric scoring. Connect a live AI provider for generated questions and narrative feedback."
          : data.source === "ai"
            ? "Questions generated by live AI for your topic and role."
            : "Questions from live AI topped up with the curated bank.",
      );
      void refresh().catch(() => undefined);
    } catch (error) {
      setActionError(
        error instanceof AiClientError ? error.message : "Could not start the session.",
      );
    } finally {
      setStarting(false);
    }
  }

  async function submitAnswer() {
    if (!active || !current || !draft.trim()) return;
    setSubmitting(true);
    setActionError(null);
    try {
      const data = await aiFetch<AnswerResponse>("/api/v1/interviews", {
        method: "POST",
        body: JSON.stringify({
          action: "answer",
          sessionId: active.id,
          answerId: current.id,
          answer: draft.trim(),
        }),
      });
      setQuestions((prev) =>
        prev.map((q) => (q.id === data.answer.id ? data.answer : q)),
      );
      setActive(data.session);
      if (data.report) setReport(data.report);
      setDraft("");
      void refresh().catch(() => undefined);
    } catch (error) {
      setActionError(
        error instanceof AiClientError ? error.message : "Could not score that answer.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  function next() {
    if (index + 1 < questions.length) {
      setIndex(index + 1);
      setDraft("");
    } else {
      setShowReport(true);
    }
  }

  async function openSession(session: SessionItem) {
    setActionError(null);
    try {
      const data = await aiFetch<DetailResponse>(`/api/v1/interviews/${session.id}`);
      setActive(data.session);
      setQuestions(data.questions);
      const firstUnanswered = data.questions.findIndex((q) => q.answerText == null);
      setIndex(firstUnanswered === -1 ? 0 : firstUnanswered);
      setReport(data.session.report);
      setShowReport(data.session.status === "completed");
      setDraft("");
      setDemoNote(null);
    } catch (error) {
      setActionError(
        error instanceof AiClientError ? error.message : "Could not open that session.",
      );
    }
  }

  async function deleteSession(session: SessionItem) {
    if (!window.confirm(`Delete this ${session.topic ?? "interview"} session and its answers?`))
      return;
    setActionError(null);
    try {
      await aiFetch(`/api/v1/interviews/${session.id}`, { method: "DELETE" });
      if (active?.id === session.id) exitSession();
      await refresh();
    } catch (error) {
      setActionError(
        error instanceof AiClientError ? error.message : "Could not delete that session.",
      );
    }
  }

  function exitSession() {
    setActive(null);
    setQuestions([]);
    setIndex(0);
    setDraft("");
    setReport(null);
    setShowReport(false);
    void refresh().catch(() => undefined);
  }

  if (loading) {
    return (
      <div className="flex items-center gap-3 py-16 text-grey" role="status">
        <Loader2 className="size-5 animate-spin text-lime" aria-hidden />
        Loading your interview practice…
      </div>
    );
  }

  if (loadError) {
    return (
      <ErrorState
        className="mt-10"
        title="Could not load interview practice"
        description={loadError}
        action={
          <Button
            variant="ghost"
            size="plain"
            arrow={false}
            onClick={() => {
              setLoading(true);
              setLoadError(null);
              refresh()
                .catch((error: unknown) =>
                  setLoadError(
                    error instanceof AiClientError
                      ? error.message
                      : "Could not load your interview history.",
                  ),
                )
                .finally(() => setLoading(false));
            }}
          >
            <RotateCcw className="size-4" aria-hidden /> Try again
          </Button>
        }
      />
    );
  }

  /* ---------------- Active session / report ---------------- */
  if (active && questions.length > 0) {
    const finished = showReport || active.status === "completed";
    return (
      <div className="mt-10">
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="ghost" size="plain" arrow={false} onClick={exitSession}>
            <ArrowLeft className="size-4" aria-hidden /> All topics
          </Button>
          <Badge variant="lime">{active.topic ?? "Interview"}</Badge>
          <Badge variant="outline">{active.difficulty ?? ""}</Badge>
          <Badge variant="outline">{active.mode}</Badge>
          {active.targetRole ? <Badge variant="outline">{active.targetRole}</Badge> : null}
        </div>
        {demoNote ? <p className="mt-4 text-sm text-grey">{demoNote}</p> : null}
        <p className="mt-2 text-sm text-grey">
          No code is executed here — coding answers are assessed as text: explain your
          approach, complexity and edge cases.
        </p>
        {actionError ? (
          <p role="alert" className="mt-4 text-sm text-danger">
            {actionError}
          </p>
        ) : null}

        {finished ? (
          <section className="mt-8 rounded-md border border-hairline bg-card p-6 sm:p-8">
            <p className="eyebrow">
              <span className="text-lime" aria-hidden>
                ●
              </span>{" "}
              Session report
            </p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink uppercase">
              {report?.averageScore != null
                ? `${Math.round(report.averageScore)}/100 average`
                : "Session complete"}
            </h2>
            <p className="mt-1 text-xs text-grey">
              {SCORE_LABEL} · {answeredCount}/{questions.length} answered
            </p>
            {report ? (
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {CRITERIA.map(({ key, label }) => (
                  <ScoreBar key={key} label={label} score={report.byCriteria[key]} />
                ))}
              </div>
            ) : null}
            <ol className="mt-8 space-y-3">
              {questions.map((q, i) => (
                <li
                  key={q.id}
                  className="flex flex-wrap items-baseline justify-between gap-2 rounded-md border border-hairline-soft px-4 py-3"
                >
                  <span className="max-w-[80%] text-sm text-body">
                    {i + 1}. {q.questionText}
                  </span>
                  <span className="font-mono text-sm text-lime">
                    {q.score == null ? "—" : `${Math.round(q.score)}/100`}
                  </span>
                </li>
              ))}
            </ol>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button variant="lime" onClick={exitSession}>
                Practise another topic
              </Button>
              <Button
                variant="ghost"
                arrow={false}
                onClick={() => {
                  setShowReport(false);
                  setIndex(0);
                }}
              >
                Review answers
              </Button>
            </div>
          </section>
        ) : current ? (
          <section className="mt-8 rounded-md border border-hairline bg-card p-6 sm:p-8">
            <div className="flex items-baseline justify-between gap-3">
              <p className="meta !text-grey">
                Question {index + 1} of {questions.length}
              </p>
              <p className="meta !text-grey">
                {answeredCount} answered
              </p>
            </div>
            <div
              role="progressbar"
              aria-label="Session progress"
              aria-valuenow={answeredCount}
              aria-valuemin={0}
              aria-valuemax={questions.length}
              className="mt-3 h-2 overflow-hidden rounded-pill bg-white/[0.07]"
            >
              <div
                className="h-full rounded-pill bg-lime transition-[width] duration-500"
                style={{ width: `${(answeredCount / questions.length) * 100}%` }}
              />
            </div>

            <h2 className="mt-6 text-xl leading-snug font-semibold text-ink sm:text-2xl">
              {current.questionText}
            </h2>

            {current.answerText != null ? (
              <>
                <div className="mt-5 rounded-md border border-hairline-soft bg-card-2 px-5 py-4">
                  <p className="meta !text-grey">Your answer</p>
                  <p className="mt-2 text-[15px] leading-relaxed whitespace-pre-wrap text-body">
                    {current.answerText}
                  </p>
                </div>
                {current.feedback ? <FeedbackPanel feedback={current.feedback} /> : null}
                <div className="mt-6 flex flex-wrap gap-3">
                  {index > 0 ? (
                    <Button
                      variant="ghost"
                      arrow={false}
                      onClick={() => setIndex(index - 1)}
                    >
                      <ArrowLeft className="size-4" aria-hidden /> Previous
                    </Button>
                  ) : null}
                  <Button variant="lime" onClick={next}>
                    {index + 1 < questions.length ? "Next question" : "See report"}
                  </Button>
                </div>
              </>
            ) : (
              <>
                <Label htmlFor="interview-answer" className="mt-6">
                  Your answer — aim for 120–200 words, with an example
                </Label>
                <textarea
                  id="interview-answer"
                  className={textareaClasses}
                  rows={8}
                  maxLength={MAX_ANSWER_CHARS}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder="Structure it: core idea first, then how it works, an example, and a trade-off…"
                  disabled={submitting}
                />
                <div className="mt-2 flex items-center justify-between gap-3">
                  <span className="text-xs text-grey-2">
                    {draft.trim() ? draft.trim().split(/\s+/).length : 0} words
                  </span>
                  <span className="text-xs text-grey-2">
                    {draft.length}/{MAX_ANSWER_CHARS}
                  </span>
                </div>
                <div className="mt-5">
                  <Button
                    variant="lime"
                    onClick={submitAnswer}
                    loading={submitting}
                    disabled={!draft.trim() || submitting}
                  >
                    {submitting ? "Scoring…" : "Submit for evaluation"}
                  </Button>
                </div>
              </>
            )}
          </section>
        ) : null}
      </div>
    );
  }

  /* ---------------- Setup + progress + history ---------------- */
  return (
    <div className="mt-10 space-y-10">
      {actionError ? (
        <p role="alert" className="text-sm text-danger">
          {actionError}
        </p>
      ) : null}

      <section aria-label="Start a session" className="rounded-md border border-hairline bg-card p-6 sm:p-8">
        <h2 className="text-xl font-semibold text-ink">Pick a topic</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {TOPICS.map((name) => {
            const stats = progressFor(name);
            const selected = topic === name;
            return (
              <button
                key={name}
                type="button"
                aria-pressed={selected}
                onClick={() => setTopic(name)}
                className={cn(
                  "rounded-md border px-4 py-4 text-left transition-colors outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime",
                  selected
                    ? "border-lime/70 bg-lime/[0.06]"
                    : "border-hairline hover:border-white/30",
                )}
              >
                <span className={cn("block font-semibold", selected ? "text-lime" : "text-ink")}>
                  {name}
                </span>
                <span className="mt-1 block text-xs text-grey">
                  {stats && stats.sessions > 0
                    ? `${stats.sessions} session${stats.sessions === 1 ? "" : "s"}${
                        stats.averageScore != null
                          ? ` · avg ${Math.round(stats.averageScore)}/100`
                          : ""
                      }`
                    : "Not practised yet"}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-7 grid gap-6 md:grid-cols-2">
          <fieldset>
            <legend className="meta mb-2 !text-grey">Difficulty</legend>
            <div className="flex flex-wrap gap-2">
              {DIFFICULTIES.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={difficulty === value}
                  onClick={() => setDifficulty(value)}
                  className={cn(
                    "min-h-11 rounded-pill border px-5 text-sm font-medium transition-colors outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime",
                    difficulty === value
                      ? "border-lime bg-lime text-on-lime"
                      : "border-hairline text-body hover:border-white/30",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="meta mb-2 !text-grey">Mode</legend>
            <div className="flex flex-wrap gap-2">
              {MODES.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={mode === value}
                  onClick={() => setMode(value)}
                  className={cn(
                    "min-h-11 rounded-pill border px-5 text-sm font-medium transition-colors outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime",
                    mode === value
                      ? "border-lime bg-lime text-on-lime"
                      : "border-hairline text-body hover:border-white/30",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-grey">
              {MODES.find((m) => m.value === mode)?.hint}. No code is executed in any
              mode — answers are assessed as text.
            </p>
          </fieldset>
          <div>
            <Label htmlFor="interview-role">Target role (optional)</Label>
            <Input
              id="interview-role"
              value={targetRole}
              maxLength={120}
              onChange={(event) => setTargetRole(event.target.value)}
              placeholder="e.g. SDE Intern, Data Analyst"
            />
          </div>
          <div>
            <Label htmlFor="interview-count">Questions</Label>
            <select
              id="interview-count"
              value={count}
              onChange={(event) => setCount(Number(event.target.value))}
              className="min-h-12 w-full rounded-pill border border-hairline bg-card px-5 text-[15px] text-ink transition-colors outline-none hover:border-white/25 focus:border-lime/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
            >
              {[3, 5, 8, 10].map((n) => (
                <option key={n} value={n}>
                  {n} questions
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-7 flex flex-wrap items-center gap-4">
          <Button variant="lime" onClick={start} loading={starting} disabled={starting}>
            <Play className="size-4" aria-hidden />
            {starting ? "Preparing questions…" : `Start ${topic} session`}
          </Button>
          <p className="text-xs text-grey">{SCORE_LABEL}.</p>
        </div>
      </section>

      <section aria-label="Progress by topic">
        <h2 className="flex items-center gap-2 text-xl font-semibold text-ink">
          <BarChart3 className="size-5 text-lime" aria-hidden /> Progress by topic
        </h2>
        {practised.length === 0 ? (
          <EmptyState
            className="mt-4"
            title="No practice yet"
            description="Finish your first session above and your per-topic average scores will appear here."
          />
        ) : (
          <div className="mt-4 grid gap-4 rounded-md border border-hairline bg-card p-6 sm:grid-cols-2">
            {practised.map((item) => (
              <div key={item.topic}>
                <ScoreBar
                  label={`${item.topic} · ${item.answeredQuestions} answered`}
                  score={item.averageScore}
                />
                <p className="mt-1 text-xs text-grey">
                  {item.completedSessions}/{item.sessions} sessions completed
                  {item.lastPractisedAt
                    ? ` · last ${new Date(item.lastPractisedAt).toLocaleDateString("en-IN")}`
                    : ""}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section aria-label="Session history">
        <h2 className="flex items-center gap-2 text-xl font-semibold text-ink">
          <History className="size-5 text-lime" aria-hidden /> History
        </h2>
        {sessions.length === 0 ? (
          <EmptyState
            className="mt-4"
            title="No sessions yet"
            description="Your interview sessions, scores and reports will be saved here so you can resume or review them."
          />
        ) : (
          <ul className="mt-4 space-y-3">
            {sessions.map((session) => (
              <li
                key={session.id}
                className="flex flex-wrap items-center gap-3 rounded-md border border-hairline bg-card px-5 py-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink">
                    {session.topic ?? "Interview"}{" "}
                    <span className="font-normal text-grey">
                      · {session.difficulty ?? ""} · {session.mode}
                      {session.targetRole ? ` · ${session.targetRole}` : ""}
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs text-grey">
                    {new Date(session.startedAt).toLocaleString("en-IN")} ·{" "}
                    {session.summary
                      ? `${session.summary.answeredCount}/${session.summary.totalQuestions} answered`
                      : session.status}
                    {session.summary?.averageScore != null
                      ? ` · avg ${Math.round(session.summary.averageScore)}/100`
                      : ""}
                  </p>
                </div>
                <Badge variant={session.status === "completed" ? "lime" : "outline"}>
                  {session.status === "completed" ? "Completed" : "In progress"}
                </Badge>
                <Button
                  variant="ghost"
                  size="plain"
                  arrow={false}
                  onClick={() => openSession(session)}
                >
                  {session.status === "completed" ? "Review" : "Resume"}
                  <ArrowRight className="size-4" aria-hidden />
                </Button>
                <button
                  type="button"
                  aria-label={`Delete ${session.topic ?? "interview"} session`}
                  onClick={() => deleteSession(session)}
                  className="grid size-11 place-items-center rounded-full border border-hairline text-grey transition-colors outline-none hover:border-danger/50 hover:text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
