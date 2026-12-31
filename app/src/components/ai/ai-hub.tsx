"use client";

import * as React from "react";
import { Loader2, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { MarkdownLite } from "./markdown-lite";
import { aiFetch, AiClientError, DEMO_BADGE_TEXT, type AiUsage } from "./ai-client";
import { AI_HUB_TABS, type AiHubTab } from "./ai-hub-tabs";


const TAB_META: Record<AiHubTab, { label: string; heading: string; description: string; cta: string }> = {
  projects: {
    label: "Projects",
    heading: "Project ideas",
    description: "Portfolio projects matched to your skills, interests and target role.",
    cta: "Generate project ideas",
  },
  "interview-questions": {
    label: "Interview questions",
    heading: "Practice questions",
    description: "Technical, HR and project-based questions for your topic and level.",
    cta: "Generate questions",
  },
  "interview-evaluate": {
    label: "Evaluate answer",
    heading: "Answer feedback",
    description: "Paste a question and your answer; get structured, honest feedback.",
    cta: "Evaluate my answer",
  },
  "resume-feedback": {
    label: "Resume feedback",
    heading: "Resume feedback",
    description: "Paste your resume text for structure and content feedback. It stays in your account.",
    cta: "Review my resume",
  },
  "skill-gap": {
    label: "Skill gap",
    heading: "Skill-gap analysis",
    description: "What you have, what the role typically expects, and what to learn first.",
    cta: "Analyse my skill gap",
  },
  roadmap: {
    label: "Roadmap",
    heading: "Career roadmap",
    description: "A phased plan sized to your weekly hours — foundations, proof, interviews.",
    cta: "Build my roadmap",
  },
};

interface FeatureResponse {
  feature: AiHubTab;
  content: string;
  demo: boolean;
  usage: AiUsage;
}

const selectClasses =
  "min-h-12 w-full rounded-pill border border-hairline bg-card px-5 text-[15px] text-ink transition-colors outline-none hover:border-white/25 focus:border-lime/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime";
const textareaClasses =
  "w-full resize-y rounded-md border border-hairline bg-card px-5 py-3.5 text-[15px] leading-relaxed text-ink transition-colors outline-none placeholder:text-grey-2 hover:border-white/25 focus:border-lime/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime";

export function AiHub({ initialTab }: { initialTab: AiHubTab }) {
  const [tab, setTab] = React.useState<AiHubTab>(initialTab);
  const [usage, setUsage] = React.useState<AiUsage | null>(null);
  const [result, setResult] = React.useState<FeatureResponse | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [running, setRunning] = React.useState(false);

  // Form state (kept across tabs so switching never loses typing).
  const [topic, setTopic] = React.useState("");
  const [targetRole, setTargetRole] = React.useState("");
  const [difficulty, setDifficulty] = React.useState("intermediate");
  const [count, setCount] = React.useState(5);
  const [question, setQuestion] = React.useState("");
  const [answer, setAnswer] = React.useState("");
  const [resumeText, setResumeText] = React.useState("");
  const [skills, setSkills] = React.useState("");
  const [goal, setGoal] = React.useState("");
  const [weeklyHours, setWeeklyHours] = React.useState("");

  React.useEffect(() => {
    let cancelled = false;
    aiFetch<AiUsage>("/api/v1/ai/usage")
      .then((data) => {
        if (!cancelled) setUsage(data);
      })
      .catch(() => {
        // Usage badge is informational; the run call surfaces real errors.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const selectTab = (next: AiHubTab) => {
    setTab(next);
    setResult(null);
    setError(null);
    setFieldErrors({});
    // Keep the URL shareable (/ai?tab=roadmap) without a navigation.
    window.history.replaceState(null, "", `/ai?tab=${next}`);
  };

  const buildPayload = (): Record<string, unknown> => {
    const base: Record<string, unknown> = { feature: tab };
    if (targetRole.trim()) base.targetRole = targetRole.trim();
    switch (tab) {
      case "projects":
        if (topic.trim()) base.topic = topic.trim();
        base.difficulty = difficulty;
        base.count = Math.min(count, 6);
        break;
      case "interview-questions":
        if (topic.trim()) base.topic = topic.trim();
        base.difficulty = difficulty;
        base.count = count;
        break;
      case "interview-evaluate":
        base.question = question.trim();
        base.answer = answer.trim();
        break;
      case "resume-feedback":
        base.resumeText = resumeText.trim();
        break;
      case "skill-gap": {
        const parsed = skills.split(",").map((s) => s.trim()).filter(Boolean);
        if (parsed.length) base.skills = parsed.slice(0, 30);
        break;
      }
      case "roadmap":
        if (goal.trim()) base.goal = goal.trim();
        if (weeklyHours.trim()) base.weeklyHours = Number(weeklyHours);
        break;
    }
    return base;
  };

  const run = async (event: React.FormEvent) => {
    event.preventDefault();
    if (running) return;
    setRunning(true);
    setError(null);
    setFieldErrors({});
    try {
      const data = await aiFetch<FeatureResponse>("/api/v1/ai/feature", {
        method: "POST",
        body: JSON.stringify(buildPayload()),
      });
      setResult(data);
      setUsage(data.usage);
    } catch (err) {
      if (err instanceof AiClientError) {
        setError(err.message);
        setFieldErrors(err.fields ?? {});
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setRunning(false);
    }
  };

  const meta = TAB_META[tab];
  const fieldError = (name: string) =>
    fieldErrors[name] ? (
      <p role="alert" className="mt-2 text-sm text-danger">
        {fieldErrors[name]}
      </p>
    ) : null;

  const difficultyField = (
    <div>
      <Label htmlFor="ai-difficulty">Difficulty</Label>
      <select
        id="ai-difficulty"
        value={difficulty}
        onChange={(event) => setDifficulty(event.target.value)}
        className={selectClasses}
      >
        <option value="beginner">Beginner</option>
        <option value="intermediate">Intermediate</option>
        <option value="advanced">Advanced</option>
      </select>
    </div>
  );
  const roleField = (
    <div>
      <Label htmlFor="ai-role">Target role (optional — defaults to your profile)</Label>
      <Input
        id="ai-role"
        value={targetRole}
        onChange={(event) => setTargetRole(event.target.value.slice(0, 120))}
        placeholder="e.g. Frontend Developer"
      />
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl">
      <p className="eyebrow">
        <span className="text-lime" aria-hidden>
          ●
        </span>{" "}
        AI tools
      </p>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[clamp(36px,5vw,60px)] leading-[0.96] font-extrabold tracking-[-0.03em] uppercase">
          Your AI <span className="serif-accent text-[1.05em]">hub</span>
          <span
            aria-hidden
            className="ml-[0.04em] inline-block size-[0.13em] rounded-full bg-lime align-baseline"
          />
        </h1>
        <div className="flex flex-wrap items-center gap-2.5">
          {usage?.mode === "demo" ? (
            <Badge variant="sample">{DEMO_BADGE_TEXT}</Badge>
          ) : usage ? (
            <Badge variant="lime">
              Live · {usage.provider} / {usage.model}
            </Badge>
          ) : null}
          {usage ? (
            <Badge variant="outline">
              {usage.used}/{usage.limit} today · resets midnight IST
            </Badge>
          ) : null}
        </div>
      </div>
      <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-body">
        Six structured tools powered by your profile. Results separate facts from
        suggestions, state uncertainty plainly, and never invent college, fee or
        placement figures.
      </p>

      <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="AI tools">
        {AI_HUB_TABS.map((entry) => (
          <button
            key={entry}
            type="button"
            role="tab"
            aria-selected={tab === entry}
            onClick={() => selectTab(entry)}
            className={cn(
              "min-h-11 rounded-pill border px-5 text-sm font-medium transition-colors duration-[260ms]",
              tab === entry
                ? "border-transparent bg-ink font-semibold text-[#0a0a0a]"
                : "border-hairline text-body hover:border-white/35 hover:text-ink",
            )}
          >
            {TAB_META[entry].label}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[420px_1fr]">
        <form
          onSubmit={run}
          className="h-fit rounded-md border border-hairline-soft bg-card p-6 sm:p-7"
          aria-label={meta.heading}
        >
          <h2 className="text-xl font-bold tracking-tight text-ink">{meta.heading}</h2>
          <p className="mt-2 text-sm leading-relaxed text-grey">{meta.description}</p>
          <div className="mt-6 space-y-5">
            {tab === "projects" || tab === "interview-questions" ? (
              <>
                <div>
                  <Label htmlFor="ai-topic">
                    {tab === "projects" ? "Theme / interest (optional)" : "Topic (optional)"}
                  </Label>
                  <Input
                    id="ai-topic"
                    value={topic}
                    onChange={(event) => setTopic(event.target.value.slice(0, 200))}
                    placeholder={tab === "projects" ? "e.g. campus life, health, finance" : "e.g. React, DBMS, DSA"}
                  />
                </div>
                {roleField}
                <div className="grid grid-cols-2 gap-4">
                  {difficultyField}
                  <div>
                    <Label htmlFor="ai-count">How many</Label>
                    <Input
                      id="ai-count"
                      type="number"
                      min={1}
                      max={tab === "projects" ? 6 : 15}
                      value={count}
                      onChange={(event) =>
                        setCount(Math.min(15, Math.max(1, Number(event.target.value) || 1)))
                      }
                    />
                  </div>
                </div>
              </>
            ) : null}

            {tab === "interview-evaluate" ? (
              <>
                {roleField}
                <div>
                  <Label htmlFor="ai-question">Interview question</Label>
                  <textarea
                    id="ai-question"
                    value={question}
                    onChange={(event) => setQuestion(event.target.value.slice(0, 2000))}
                    rows={2}
                    placeholder="Tell me about a project you built…"
                    className={textareaClasses}
                    aria-invalid={Boolean(fieldErrors.question)}
                  />
                  {fieldError("question")}
                </div>
                <div>
                  <Label htmlFor="ai-answer">Your answer</Label>
                  <textarea
                    id="ai-answer"
                    value={answer}
                    onChange={(event) => setAnswer(event.target.value.slice(0, 6000))}
                    rows={7}
                    placeholder="Type the answer as you would say it…"
                    className={textareaClasses}
                    aria-invalid={Boolean(fieldErrors.answer)}
                  />
                  <p className="meta mt-2 !text-[10px]">{answer.length}/6000</p>
                  {fieldError("answer")}
                </div>
              </>
            ) : null}

            {tab === "resume-feedback" ? (
              <>
                {roleField}
                <div>
                  <Label htmlFor="ai-resume">Resume text</Label>
                  <textarea
                    id="ai-resume"
                    value={resumeText}
                    onChange={(event) => setResumeText(event.target.value.slice(0, 12_000))}
                    rows={10}
                    placeholder="Paste your resume text here — education, skills, projects, experience…"
                    className={textareaClasses}
                    aria-invalid={Boolean(fieldErrors.resumeText)}
                  />
                  <p className="meta mt-2 !text-[10px]">
                    {resumeText.length}/12000 · analysed for you only, never shared
                  </p>
                  {fieldError("resumeText")}
                </div>
              </>
            ) : null}

            {tab === "skill-gap" ? (
              <>
                {roleField}
                <div>
                  <Label htmlFor="ai-skills">Skills to assess (optional, comma separated)</Label>
                  <Input
                    id="ai-skills"
                    value={skills}
                    onChange={(event) => setSkills(event.target.value.slice(0, 600))}
                    placeholder="Defaults to your profile skills"
                  />
                </div>
              </>
            ) : null}

            {tab === "roadmap" ? (
              <>
                <div>
                  <Label htmlFor="ai-goal">Goal (optional — defaults to your profile)</Label>
                  <Input
                    id="ai-goal"
                    value={goal}
                    onChange={(event) => setGoal(event.target.value.slice(0, 500))}
                    placeholder="e.g. Placement-ready full-stack developer by final year"
                  />
                </div>
                {roleField}
                <div>
                  <Label htmlFor="ai-hours">Weekly hours (optional)</Label>
                  <Input
                    id="ai-hours"
                    type="number"
                    min={1}
                    max={80}
                    value={weeklyHours}
                    onChange={(event) => setWeeklyHours(event.target.value)}
                    placeholder="Defaults to your profile"
                  />
                </div>
              </>
            ) : null}
          </div>

          {error ? (
            <p role="alert" className="mt-5 rounded-sm border border-danger/30 bg-danger/[0.05] px-4 py-3 text-sm text-body">
              {error}
            </p>
          ) : null}
          <Button type="submit" className="mt-6 w-full" disabled={running} loading={running}>
            {running ? "Working…" : meta.cta}
          </Button>
        </form>

        <section
          aria-label={`${meta.heading} result`}
          aria-live="polite"
          className="min-h-[420px] rounded-md border border-hairline-soft bg-card p-6 sm:p-7"
        >
          {running ? (
            <p className="flex items-center gap-2.5 text-sm text-grey" role="status">
              <Loader2 className="size-4 animate-spin text-lime" aria-hidden />
              {usage?.mode === "demo" ? "Preparing your sample result…" : "Generating…"}
            </p>
          ) : result ? (
            <>
              <div className="mb-5 flex flex-wrap items-center gap-2.5">
                <Badge variant={result.demo ? "sample" : "lime"}>
                  {result.demo ? "Demo sample" : "Live AI"}
                </Badge>
                <Badge variant="unverified">Guidance — verify important facts officially</Badge>
              </div>
              <MarkdownLite content={result.content} />
            </>
          ) : (
            <div className="flex h-full flex-col items-start justify-center gap-4 py-10">
              <span className="grid size-12 place-items-center rounded-full border border-hairline text-lime">
                <Sparkles className="size-5" aria-hidden />
              </span>
              <h2 className="text-2xl font-extrabold tracking-tight text-ink uppercase">
                {meta.heading}
              </h2>
              <p className="max-w-md text-sm leading-relaxed text-grey">
                {meta.description} Fill the form and run it — the structured result appears
                here, personalised from your profile.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
