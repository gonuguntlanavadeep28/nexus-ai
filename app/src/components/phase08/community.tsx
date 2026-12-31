"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bookmark, BookmarkCheck, Flag, Heart, MessageSquare, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/states";
import type { ExperienceRow } from "@/lib/phase08/types";
import { api, selectCls, textareaCls } from "./shared";

export function difficultyLabel(d?: string | null) {
  return ({ easy: "Easy", medium: "Medium", hard: "Hard", very_hard: "Very hard" } as Record<string, string>)[d ?? ""] ?? "Difficulty not stated";
}

export function CommunityClient() {
  const [rows, setRows] = React.useState<(ExperienceRow & { is_mine?: boolean })[]>([]);
  const [company, setCompany] = React.useState(""); const [role, setRole] = React.useState("");
  const [difficulty, setDifficulty] = React.useState(""); const [tab, setTab] = React.useState("");
  const [loading, setLoading] = React.useState(true); const [error, setError] = React.useState("");
  const load = React.useCallback(async () => {
    setLoading(true);
    const p = new URLSearchParams({ company, role, difficulty });
    if (tab) p.set(tab, "1");
    try { const d = await api(`/api/v1/community/experiences?${p}`); setRows(d.experiences); setError(""); }
    catch (e) { setError(e instanceof Error ? e.message : "Failed to load"); }
    setLoading(false);
  }, [company, role, difficulty, tab]);
  React.useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  async function like(x: ExperienceRow) {
    try {
      const d = await api("/api/v1/community/actions", { method: "POST",
        body: JSON.stringify({ action: "toggle_like", experienceId: x.id }) });
      setRows((r) => r.map((y) => y.id === x.id
        ? { ...y, liked: d.active, like_count: (y.like_count ?? 0) + (d.active ? 1 : -1) } : y));
    } catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); }
  }
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        {[["", "All experiences"], ["mine", "My submissions"], ["saved", "Saved"]].map(([v, label]) => (
          <button key={label} aria-pressed={tab === v} onClick={() => setTab(v ?? "")}
            className={`min-h-11 rounded-pill border px-5 text-sm ${tab === v ? "border-lime bg-lime font-semibold text-on-lime" : "border-hairline text-ink"}`}>{label}</button>
        ))}
        <Button asChild size="sm" className="ml-auto"><Link href="/community/new"><Plus aria-hidden /> Share experience</Link></Button>
      </div>
      <div className="mt-5 grid gap-3 md:grid-cols-3" role="search">
        <Input aria-label="Filter by company" placeholder="Company…" value={company} onChange={(e) => setCompany(e.target.value)} />
        <Input aria-label="Filter by job role" placeholder="Job role…" value={role} onChange={(e) => setRole(e.target.value)} />
        <select aria-label="Filter by difficulty" className={selectCls} value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
          <option value="">All difficulties</option><option value="easy">Easy</option>
          <option value="medium">Medium</option><option value="hard">Hard</option><option value="very_hard">Very hard</option>
        </select>
      </div>
      <div className="mt-8 grid gap-5">
        {loading ? <p className="text-grey">Loading experiences…</p>
        : error ? <EmptyState title="Community unavailable" description={error} />
        : rows.length === 0 ? <EmptyState title="No interview experiences yet"
            description="Be the first to share your interview rounds and questions. It helps juniors more than any brochure."
            action={<Button asChild size="sm"><Link href="/community/new">Share your experience</Link></Button>} />
        : rows.map((x) => (
          <Card key={x.id} className="transition-colors hover:border-white/25">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="chip">{x.company}</Badge>
              <Badge variant="outline">{difficultyLabel(x.difficulty)}</Badge>
              {x.outcome && <Badge variant="outline">{x.outcome.replace("_", " ")}</Badge>}
              <span className="ml-auto text-xs text-grey">{x.author_name} · {new Date(x.created_at).toLocaleDateString("en-IN")}</span>
            </div>
            <h2 className="mt-4 text-2xl font-semibold text-ink">
              <Link className="hover:text-lime" href={`/community/${x.id}`}>{x.role} interview at {x.company}</Link>
            </h2>
            <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-body">{x.description ?? x.tips}</p>
            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-hairline-soft pt-4">
              <button aria-pressed={x.liked} onClick={() => like(x)}
                className="inline-flex min-h-11 items-center gap-2 rounded-pill border border-hairline px-4 text-sm text-ink hover:border-lime/60">
                <Heart className={`size-4 ${x.liked ? "fill-lime text-lime" : ""}`} aria-hidden /> {x.like_count ?? 0}
              </button>
              <Link href={`/community/${x.id}`} className="inline-flex min-h-11 items-center gap-2 rounded-pill border border-hairline px-4 text-sm text-ink hover:border-lime/60">
                <MessageSquare className="size-4" aria-hidden /> {x.comment_count ?? 0} comments
              </Link>
              {x.interview_date && <span className="text-xs text-grey">Interviewed {x.interview_date}</span>}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function ExperienceForm({ initial, id }: { initial?: ExperienceRow; id?: string }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [rounds, setRounds] = React.useState<{ name: string; description?: string }[]>(initial?.rounds?.length ? initial.rounds : [{ name: "" }]);
  const [questions, setQuestions] = React.useState<{ question: string; topic?: string }[]>(
    initial?.questions?.length ? initial.questions : [{ question: "" }]);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true);
    const f = new FormData(e.currentTarget);
    const payload = {
      company: f.get("company"), role: f.get("role"), location: f.get("location") || null,
      interviewDate: f.get("interviewDate") || null, difficulty: f.get("difficulty"),
      description: f.get("description"), outcome: f.get("outcome") || null, tips: f.get("tips") || null,
      rounds: rounds.filter((r) => r.name.trim()), questions: questions.filter((q) => q.question.trim()),
    };
    try {
      const d = await api(id ? `/api/v1/community/experiences/${id}` : "/api/v1/community/experiences",
        { method: id ? "PATCH" : "POST", body: JSON.stringify(payload) });
      toast.success(id ? "Experience updated" : "Experience published");
      router.push(`/community/${d.experience.id}`); router.refresh();
    } catch (err) { toast.error(err instanceof Error ? err.message : "Failed to save"); setBusy(false); }
  }
  return (
    <form onSubmit={submit} className="grid gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div><Label htmlFor="company">Company *</Label><Input id="company" name="company" required maxLength={80} defaultValue={initial?.company} /></div>
        <div><Label htmlFor="role">Job role *</Label><Input id="role" name="role" required maxLength={80} defaultValue={initial?.role} /></div>
        <div><Label htmlFor="location">Location</Label><Input id="location" name="location" maxLength={80} defaultValue={initial?.location ?? ""} /></div>
        <div><Label htmlFor="interviewDate">Interview date</Label>
          <Input id="interviewDate" name="interviewDate" type="date" defaultValue={initial?.interview_date ?? ""} /></div>
        <div><Label htmlFor="difficulty">Difficulty *</Label>
          <select id="difficulty" name="difficulty" className={`${selectCls} w-full`} defaultValue={initial?.difficulty ?? "medium"}>
            <option value="easy">Easy</option><option value="medium">Medium</option>
            <option value="hard">Hard</option><option value="very_hard">Very hard</option>
          </select></div>
        <div><Label htmlFor="outcome">Outcome</Label>
          <select id="outcome" name="outcome" className={`${selectCls} w-full`} defaultValue={initial?.outcome ?? "not_disclosed"}>
            <option value="offer">Offer</option><option value="rejected">Rejected</option>
            <option value="waiting">Waiting</option><option value="not_disclosed">Not disclosed</option>
          </select></div>
      </div>
      <div><Label htmlFor="description">Describe your experience *</Label>
        <textarea id="description" name="description" required minLength={20} maxLength={10000} rows={6}
          className={textareaCls} defaultValue={initial?.description ?? initial?.tips ?? ""}
          placeholder="How it went, what surprised you, what you would prepare differently…" /></div>
      <fieldset className="grid gap-3"><legend className="meta mb-2 !text-grey">Interview rounds</legend>
        {rounds.map((r, i) => (
          <div key={i} className="grid gap-2 sm:grid-cols-[1fr_2fr_auto]">
            <Input aria-label={`Round ${i + 1} name`} placeholder="Round name (e.g. DSA)" value={r.name}
              onChange={(e) => setRounds(rounds.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} />
            <Input aria-label={`Round ${i + 1} description`} placeholder="What happened in this round?" value={r.description ?? ""}
              onChange={(e) => setRounds(rounds.map((x, j) => j === i ? { ...x, description: e.target.value } : x))} />
            <button type="button" aria-label={`Remove round ${i + 1}`} className="min-h-11 px-3 text-grey hover:text-ink"
              onClick={() => setRounds(rounds.filter((_, j) => j !== i))}><Trash2 className="size-4" aria-hidden /></button>
          </div>))}
        {rounds.length < 10 && <button type="button" className="justify-self-start text-sm text-lime"
          onClick={() => setRounds([...rounds, { name: "" }])}>+ Add round</button>}
      </fieldset>
      <fieldset className="grid gap-3"><legend className="meta mb-2 !text-grey">Questions asked</legend>
        {questions.map((q, i) => (
          <div key={i} className="grid gap-2 sm:grid-cols-[2fr_1fr_auto]">
            <Input aria-label={`Question ${i + 1}`} placeholder="Exact question you remember" value={q.question}
              onChange={(e) => setQuestions(questions.map((x, j) => j === i ? { ...x, question: e.target.value } : x))} />
            <Input aria-label={`Question ${i + 1} topic`} placeholder="Topic (DSA, HR…)" value={q.topic ?? ""}
              onChange={(e) => setQuestions(questions.map((x, j) => j === i ? { ...x, topic: e.target.value } : x))} />
            <button type="button" aria-label={`Remove question ${i + 1}`} className="min-h-11 px-3 text-grey hover:text-ink"
              onClick={() => setQuestions(questions.filter((_, j) => j !== i))}><Trash2 className="size-4" aria-hidden /></button>
          </div>))}
        {questions.length < 30 && <button type="button" className="justify-self-start text-sm text-lime"
          onClick={() => setQuestions([...questions, { question: "" }])}>+ Add question</button>}
      </fieldset>
      <div><Label htmlFor="tips">Tips for juniors</Label>
        <textarea id="tips" name="tips" maxLength={10000} rows={3} className={textareaCls} defaultValue={initial?.tips ?? ""} /></div>
      <p className="text-xs text-grey">Posting limit: 3 experiences/day. No personal data, no spam links. Moderators can remove content.</p>
      <Button type="submit" loading={busy} className="justify-self-start">{id ? "Save changes" : "Publish experience"}</Button>
    </form>
  );
}

export function ReportButton({ targetType, targetId }: { targetType: "experience" | "comment"; targetId: string }) {
  const [open, setOpen] = React.useState(false);
  const [reason, setReason] = React.useState("spam"); const [details, setDetails] = React.useState("");
  if (!open) return <button onClick={() => setOpen(true)}
    className="inline-flex min-h-11 items-center gap-2 rounded-pill border border-hairline px-4 text-sm text-grey hover:text-ink">
    <Flag className="size-4" aria-hidden /> Report</button>;
  return (
    <form className="flex flex-wrap items-center gap-2" onSubmit={async (e) => {
      e.preventDefault();
      try {
        await api("/api/v1/community/actions", { method: "POST",
          body: JSON.stringify({ action: "report", targetType, targetId, reason, details }) });
        toast.success("Reported. A moderator will review it."); setOpen(false);
      } catch (err) { toast.error(err instanceof Error ? err.message : "Failed"); }
    }}>
      <select aria-label="Report reason" className={selectCls} value={reason} onChange={(e) => setReason(e.target.value)}>
        <option value="spam">Spam</option><option value="abuse">Abuse</option>
        <option value="misinformation">Misinformation</option><option value="personal_data">Personal data</option>
        <option value="other">Other</option>
      </select>
      <Input aria-label="Report details" placeholder="Details (optional)" value={details}
        onChange={(e) => setDetails(e.target.value)} className="!w-56" />
      <Button type="submit" size="sm">Send report</Button>
      <button type="button" className="text-sm text-grey underline" onClick={() => setOpen(false)}>Cancel</button>
    </form>
  );
}
export { Bookmark, BookmarkCheck };
