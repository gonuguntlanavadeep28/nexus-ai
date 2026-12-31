"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bookmark, BookmarkCheck, Heart, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import type { ExperienceRow } from "@/lib/phase08/types";
import { api, textareaCls } from "./shared";
import { difficultyLabel, ReportButton } from "./community";

interface Comment { id: string; body: string; author_name: string; created_at: string; is_mine: boolean }
interface Question { id: string; question: string; topic: string | null; saved: boolean }

export function ExperienceDetailClient({ id }: { id: string }) {
  const router = useRouter();
  const [exp, setExp] = React.useState<(ExperienceRow & { is_mine?: boolean }) | null>(null);
  const [comments, setComments] = React.useState<Comment[]>([]);
  const [questions, setQuestions] = React.useState<Question[]>([]);
  const [error, setError] = React.useState(""); const [body, setBody] = React.useState("");
  const load = React.useCallback(async () => {
    try {
      const d = await api(`/api/v1/community/experiences/${id}`);
      setExp(d.experience); setComments(d.comments); setQuestions(d.questions);
    } catch (e) { setError(e instanceof Error ? e.message : "Failed"); }
  }, [id]);
  React.useEffect(() => { const t = setTimeout(load, 0); return () => clearTimeout(t); }, [load]);
  if (error) return <EmptyState title="Experience unavailable" description={error} />;
  if (!exp) return <p className="text-grey">Loading experience…</p>;

  async function act(payload: Record<string, unknown>, msg?: string) {
    try { const d = await api("/api/v1/community/actions", { method: "POST", body: JSON.stringify(payload) });
      if (msg) toast.success(msg); return d;
    } catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); }
  }
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <Badge variant="chip">{exp.company}</Badge>
        <Badge variant="outline">{difficultyLabel(exp.difficulty)}</Badge>
        {exp.outcome && <Badge variant="outline">{exp.outcome.replace("_", " ")}</Badge>}
        {exp.status === "removed" && <Badge variant="unverified">Removed by moderator</Badge>}
      </div>
      <h1 className="mt-5 text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
        {exp.role} interview at {exp.company}</h1>
      <p className="mt-3 text-sm text-grey">By {exp.author_name}
        {exp.interview_date ? <> · Interviewed {exp.interview_date}</> : null}
        {exp.location ? <> · {exp.location}</> : null}</p>
      <p className="mt-6 max-w-3xl whitespace-pre-wrap leading-relaxed text-body">{exp.description ?? exp.tips}</p>

      <div className="mt-7 flex flex-wrap gap-2">
        <button aria-pressed={exp.liked} className="inline-flex min-h-11 items-center gap-2 rounded-pill border border-hairline px-4 text-sm text-ink hover:border-lime/60"
          onClick={async () => { const d = await act({ action: "toggle_like", experienceId: exp.id });
            if (d) setExp({ ...exp, liked: d.active, like_count: (exp.like_count ?? 0) + (d.active ? 1 : -1) }); }}>
          <Heart className={`size-4 ${exp.liked ? "fill-lime text-lime" : ""}`} aria-hidden /> {exp.like_count ?? 0} useful
        </button>
        <button aria-pressed={exp.saved} className="inline-flex min-h-11 items-center gap-2 rounded-pill border border-hairline px-4 text-sm text-ink hover:border-lime/60"
          onClick={async () => { const d = await act({ action: "toggle_save", experienceId: exp.id }, "Saved list updated");
            if (d) setExp({ ...exp, saved: d.active }); }}>
          {exp.saved ? <BookmarkCheck className="size-4 text-lime" aria-hidden /> : <Bookmark className="size-4" aria-hidden />}
          {exp.saved ? "Saved" : "Save"}
        </button>
        {exp.is_mine && <>
          <Link href={`/community/${exp.id}/edit`} className="inline-flex min-h-11 items-center gap-2 rounded-pill border border-hairline px-4 text-sm text-ink hover:border-lime/60">
            <Pencil className="size-4" aria-hidden /> Edit</Link>
          <button className="inline-flex min-h-11 items-center gap-2 rounded-pill border border-hairline px-4 text-sm text-danger"
            onClick={async () => { if (!confirm("Delete this experience?")) return;
              try { await api(`/api/v1/community/experiences/${exp.id}`, { method: "DELETE" });
                toast.success("Deleted"); router.push("/community"); }
              catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); } }}>
            <Trash2 className="size-4" aria-hidden /> Delete</button>
        </>}
        <ReportButton targetType="experience" targetId={exp.id} />
      </div>

      {exp.rounds?.length > 0 && <section className="mt-12">
        <h2 className="text-3xl font-semibold text-ink">Rounds</h2>
        <div className="mt-5 grid gap-4">{exp.rounds.map((r, i) => (
          <Card key={i}><p className="meta !text-lime">Round {i + 1}</p>
            <h3 className="mt-1 text-xl font-semibold text-ink">{r.name}</h3>
            {r.description && <p className="mt-2 whitespace-pre-wrap text-sm text-body">{r.description}</p>}</Card>))}
        </div></section>}

      <section className="mt-12">
        <h2 className="text-3xl font-semibold text-ink">Questions asked</h2>
        <div className="mt-5 grid gap-3">
          {questions.length === 0 && (exp.questions?.length
            ? exp.questions.map((q, i) => <Card key={i}><p className="text-ink">{q.question}</p>
                {q.topic && <Badge variant="outline" className="mt-2">{q.topic}</Badge>}</Card>)
            : <EmptyState title="No questions published" description="The author did not list specific questions." />)}
          {questions.map((q) => (
            <Card key={q.id} className="flex items-start justify-between gap-4">
              <div><p className="text-ink">{q.question}</p>
                {q.topic && <Badge variant="outline" className="mt-2">{q.topic}</Badge>}</div>
              <button aria-pressed={q.saved} aria-label={q.saved ? "Unsave question" : "Save question"}
                className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-pill border border-hairline px-4 text-sm text-ink hover:border-lime/60"
                onClick={async () => { const d = await act({ action: "toggle_save_question", questionId: q.id }, "Question saved list updated");
                  if (d) setQuestions(questions.map((x) => x.id === q.id ? { ...x, saved: d.active } : x)); }}>
                {q.saved ? <BookmarkCheck className="size-4 text-lime" aria-hidden /> : <Bookmark className="size-4" aria-hidden />}
                {q.saved ? "Saved" : "Save"}
              </button>
            </Card>))}
        </div>
      </section>

      {exp.tips && exp.tips !== exp.description && <section className="mt-12">
        <h2 className="text-3xl font-semibold text-ink">Tips</h2>
        <p className="mt-4 max-w-3xl whitespace-pre-wrap text-body">{exp.tips}</p></section>}

      <section className="mt-12">
        <h2 className="text-3xl font-semibold text-ink">Comments ({comments.length})</h2>
        <div className="mt-5 grid gap-4">
          {comments.map((c) => (
            <Card key={c.id}>
              <p className="text-xs text-grey">{c.author_name} · {new Date(c.created_at).toLocaleString("en-IN")}</p>
              <p className="mt-2 whitespace-pre-wrap text-body">{c.body}</p>
              <div className="mt-3 flex gap-2">
                {c.is_mine && <button className="text-sm text-danger underline"
                  onClick={async () => { await act({ action: "delete_comment", commentId: c.id }, "Comment deleted"); load(); }}>Delete</button>}
                <ReportButton targetType="comment" targetId={c.id} />
              </div>
            </Card>))}
          {comments.length === 0 && <p className="text-grey">No comments yet. Ask a helpful question.</p>}
        </div>
        <form className="mt-6 grid gap-3" onSubmit={async (e) => {
          e.preventDefault();
          const d = await act({ action: "comment", experienceId: exp.id, body }, "Comment posted");
          if (d) { setBody(""); load(); }
        }}>
          <label htmlFor="comment" className="meta !text-grey">Add a comment</label>
          <textarea id="comment" required minLength={2} maxLength={4000} rows={3} className={textareaCls}
            value={body} onChange={(e) => setBody(e.target.value)} placeholder="Ask about preparation, rounds, timeline…" />
          <Button type="submit" size="sm" className="justify-self-start">Post comment</Button>
        </form>
      </section>
    </div>
  );
}
