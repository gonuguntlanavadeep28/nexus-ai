"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bookmark, Heart, MessageCircle, Search } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { api, selectCls, textareaCls } from "@/components/phase08/shared";
import { CATEGORIES, CATEGORY_LABELS } from "@/lib/phase10/validation";

export interface Post {
  id: string; title: string; body: string; tags: string[]; category: string;
  post_type: string; status: string; accepted_comment_id: string | null;
  created_at: string; authorName: string; likeCount: number; likedByMe: boolean;
  savedByMe: boolean; commentCount: number; mine: boolean;
}
const inputCls =
  "min-h-12 w-full rounded-pill border border-hairline bg-card px-5 text-[15px] text-ink outline-none placeholder:text-grey-2 focus:border-lime/70";

export function DiscussionsClient() {
  const router = useRouter();
  const [posts, setPosts] = React.useState<Post[]>([]);
  const [error, setError] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [q, setQ] = React.useState("");
  const [category, setCategory] = React.useState("");
  const [type, setType] = React.useState("");
  const [sort, setSort] = React.useState("new");
  const [tab, setTab] = React.useState("all");
  const [form, setForm] = React.useState({ title: "", body: "", category: "general", postType: "discussion", tags: "" });
  const [posting, setPosting] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      if (q) p.set("q", q);
      if (category) p.set("category", category);
      if (type) p.set("type", type);
      p.set("sort", sort);
      if (tab === "saved") p.set("saved", "1");
      if (tab === "mine") p.set("mine", "1");
      const d = await api(`/api/v1/discussions?${p}`);
      setPosts(d.posts); setError("");
    } catch (e) { setError(e instanceof Error ? e.message : "Failed to load"); }
    setLoading(false);
  }, [q, category, type, sort, tab]);
  React.useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  async function create(e: React.FormEvent) {
    e.preventDefault(); setPosting(true);
    try {
      const d = await api("/api/v1/discussions", {
        method: "POST",
        body: JSON.stringify({ ...form, tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean) }),
      });
      toast.success("Posted");
      router.push(`/discussions/${d.post.id}`);
    } catch (err) { toast.error(err instanceof Error ? err.message : "Could not post"); setPosting(false); }
  }
  async function toggle(post: Post, action: string) {
    try {
      const body = action === "toggle_like"
        ? { action, targetType: "post", targetId: post.id }
        : { action, postId: post.id };
      const d = await api("/api/v1/discussions/actions", { method: "POST", body: JSON.stringify(body) });
      setPosts((rows) => rows.map((r) => r.id !== post.id ? r : action === "toggle_like"
        ? { ...r, likedByMe: d.active, likeCount: r.likeCount + (d.active ? 1 : -1) }
        : { ...r, savedByMe: d.active }));
    } catch (err) { toast.error(err instanceof Error ? err.message : "Failed"); }
  }

  return (
    <div className="grid gap-8">
      <Card>
        <h2 className="text-xl font-semibold text-ink">Start a discussion or ask a question</h2>
        <form onSubmit={create} className="mt-5 grid gap-3">
          <label className="sr-only" htmlFor="post-title">Title</label>
          <input id="post-title" className={inputCls} placeholder="Title (at least 10 characters)"
            value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <label className="sr-only" htmlFor="post-body">Details</label>
          <textarea id="post-body" className={textareaCls} rows={4}
            placeholder="Share context: your branch, year, what you tried, what you need…"
            value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} required />
          <div className="flex flex-wrap gap-3">
            <label className="sr-only" htmlFor="post-category">Category</label>
            <select id="post-category" className={selectCls} value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
            </select>
            <label className="sr-only" htmlFor="post-type">Post type</label>
            <select id="post-type" className={selectCls} value={form.postType}
              onChange={(e) => setForm({ ...form, postType: e.target.value })}>
              <option value="discussion">Discussion</option>
              <option value="question">Question (Q&amp;A)</option>
            </select>
            <label className="sr-only" htmlFor="post-tags">Tags, comma separated</label>
            <input id="post-tags" className={`${inputCls} max-w-64`} placeholder="Tags: python, placements"
              value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
            <Button type="submit" size="plain" loading={posting}>Post</Button>
          </div>
        </form>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-56 flex-1">
          <Search className="absolute top-1/2 left-4 size-4 -translate-y-1/2 text-grey" aria-hidden />
          <label className="sr-only" htmlFor="disc-search">Search discussions</label>
          <input id="disc-search" className={`${inputCls} pl-11`} placeholder="Search title, body or tag…"
            value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <label className="sr-only" htmlFor="disc-category">Filter by category</label>
        <select id="disc-category" className={selectCls} value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
        </select>
        <label className="sr-only" htmlFor="disc-type">Filter by type</label>
        <select id="disc-type" className={selectCls} value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">Discussions + questions</option>
          <option value="question">Questions</option>
          <option value="discussion">Discussions</option>
        </select>
        <label className="sr-only" htmlFor="disc-sort">Sort</label>
        <select id="disc-sort" className={selectCls} value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="new">Newest</option>
          <option value="top">Most liked</option>
        </select>
      </div>
      <div className="flex gap-2" role="tablist" aria-label="Discussion views">
        {[["all", "All"], ["mine", "My posts"], ["saved", "Saved"]].map(([v, label]) => (
          <button key={v} role="tab" aria-selected={tab === v} onClick={() => setTab(v ?? "all")}
            className={`min-h-11 rounded-pill border px-5 text-sm ${tab === v ? "border-lime/60 text-lime" : "border-hairline text-body hover:text-ink"}`}>
            {label}
          </button>
        ))}
      </div>

      {error ? <EmptyState title="Discussions unavailable" description={error} />
        : loading ? <p className="text-grey">Loading discussions…</p>
        : !posts.length ? <EmptyState title="No posts yet" description="Be the first to start a discussion in this view." />
        : (
          <div className="grid gap-4">
            {posts.map((p) => (
              <Card key={p.id}>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={p.post_type === "question" ? "lime" : "chip"}>
                    {p.post_type === "question" ? "Question" : "Discussion"}
                  </Badge>
                  <Badge variant="outline">{CATEGORY_LABELS[p.category as keyof typeof CATEGORY_LABELS] ?? p.category}</Badge>
                  {p.accepted_comment_id ? <Badge variant="sample">Answered</Badge> : null}
                  {p.status === "removed" ? <Badge variant="unverified">Removed</Badge> : null}
                  <span className="ml-auto text-xs text-grey">
                    {p.authorName} · {new Date(p.created_at).toLocaleDateString("en-IN")}
                  </span>
                </div>
                <Link href={`/discussions/${p.id}`} className="mt-3 block text-xl font-semibold text-ink hover:text-lime">
                  {p.title}
                </Link>
                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-grey">{p.body}</p>
                {p.tags.length ? (
                  <p className="mt-3 flex flex-wrap gap-2">
                    {p.tags.map((t) => <Badge key={t} variant="outline">#{t}</Badge>)}
                  </p>
                ) : null}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Button size="sm" variant="ghost" arrow={false} onClick={() => toggle(p, "toggle_like")}
                    aria-pressed={p.likedByMe}>
                    <Heart className={`size-4 ${p.likedByMe ? "fill-lime text-lime" : ""}`} aria-hidden /> {p.likeCount}
                  </Button>
                  <Button size="sm" variant="ghost" arrow={false} asChild>
                    <Link href={`/discussions/${p.id}`}>
                      <MessageCircle className="size-4" aria-hidden /> {p.commentCount} comments
                    </Link>
                  </Button>
                  <Button size="sm" variant="ghost" arrow={false} onClick={() => toggle(p, "toggle_save")}
                    aria-pressed={p.savedByMe}>
                    <Bookmark className={`size-4 ${p.savedByMe ? "fill-lime text-lime" : ""}`} aria-hidden />
                    {p.savedByMe ? "Saved" : "Save"}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
    </div>
  );
}
