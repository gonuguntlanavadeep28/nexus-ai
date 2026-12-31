"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BadgeCheck, Bookmark, Flag, Heart } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { api, selectCls, textareaCls } from "@/components/phase08/shared";
import { CATEGORY_LABELS } from "@/lib/phase10/validation";
import type { Post } from "./discussions";

interface Comment {
  id: string; parent_comment_id: string | null; body: string; status: string;
  created_at: string; authorName: string; likeCount: number; likedByMe: boolean;
  mine: boolean; accepted: boolean;
}

export function PostDetailClient({ id }: { id: string }) {
  const router = useRouter();
  const [post, setPost] = React.useState<Post | null>(null);
  const [comments, setComments] = React.useState<Comment[]>([]);
  const [error, setError] = React.useState("");
  const [body, setBody] = React.useState("");
  const [replyTo, setReplyTo] = React.useState<string | null>(null);
  const [replyBody, setReplyBody] = React.useState("");
  const [editing, setEditing] = React.useState<string | null>(null);
  const [editBody, setEditBody] = React.useState("");
  const [reportReason, setReportReason] = React.useState("spam");

  const load = React.useCallback(async () => {
    try {
      const d = await api(`/api/v1/discussions/${id}`);
      setPost(d.post); setComments(d.comments); setError("");
    } catch (e) { setError(e instanceof Error ? e.message : "Failed to load"); }
  }, [id]);
  React.useEffect(() => { const t = setTimeout(load, 0); return () => clearTimeout(t); }, [load]);

  async function act(payload: Record<string, unknown>, ok: string) {
    try {
      await api("/api/v1/discussions/actions", { method: "POST", body: JSON.stringify(payload) });
      toast.success(ok); load();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); }
  }
  async function report(targetType: string, targetId: string) {
    await act({ action: "report", targetType, targetId, reason: reportReason }, "Report sent to moderators");
  }

  if (error) return <EmptyState title="Post unavailable" description={error} />;
  if (!post) return <p className="text-grey">Loading post…</p>;
  const top = comments.filter((c) => !c.parent_comment_id);
  const replies = (parentId: string) => comments.filter((c) => c.parent_comment_id === parentId);

  const commentCard = (c: Comment, isReply = false) => (
    <Card key={c.id} className={isReply ? "ml-6 sm:ml-12" : ""}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold text-ink">{c.authorName}</span>
        {c.accepted ? <Badge variant="sample">Accepted answer</Badge> : null}
        {c.status === "removed" ? <Badge variant="unverified">Removed</Badge> : null}
        <span className="ml-auto text-xs text-grey">{new Date(c.created_at).toLocaleString("en-IN")}</span>
      </div>
      {editing === c.id ? (
        <form className="mt-3 grid gap-3" onSubmit={(e) => {
          e.preventDefault();
          act({ action: "edit_comment", commentId: c.id, body: editBody }, "Comment updated");
          setEditing(null);
        }}>
          <label className="sr-only" htmlFor={`edit-${c.id}`}>Edit comment</label>
          <textarea id={`edit-${c.id}`} className={textareaCls} rows={3} value={editBody}
            onChange={(e) => setEditBody(e.target.value)} required />
          <div className="flex gap-2">
            <Button size="sm" type="submit">Save</Button>
            <Button size="sm" variant="ghost" type="button" onClick={() => setEditing(null)}>Cancel</Button>
          </div>
        </form>
      ) : (
        <p className="mt-2 whitespace-pre-wrap text-[15px] leading-relaxed text-body">{c.body}</p>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" variant="ghost" arrow={false} aria-pressed={c.likedByMe}
          onClick={() => act({ action: "toggle_like", targetType: "comment", targetId: c.id }, c.likedByMe ? "Like removed" : "Liked")}>
          <Heart className={`size-4 ${c.likedByMe ? "fill-lime text-lime" : ""}`} aria-hidden /> {c.likeCount}
        </Button>
        {!isReply ? (
          <Button size="sm" variant="ghost" arrow={false}
            onClick={() => setReplyTo(replyTo === c.id ? null : c.id)}>Reply</Button>
        ) : null}
        {post.mine && post.post_type === "question" && !isReply ? (
          <Button size="sm" variant="ghost" arrow={false}
            onClick={() => act({ action: "accept_answer", postId: post.id, commentId: c.accepted ? null : c.id },
              c.accepted ? "Accepted answer cleared" : "Answer accepted")}>
            <BadgeCheck className="size-4" aria-hidden /> {c.accepted ? "Unaccept" : "Accept answer"}
          </Button>
        ) : null}
        {c.mine ? (
          <>
            <Button size="sm" variant="ghost" arrow={false}
              onClick={() => { setEditing(c.id); setEditBody(c.body); }}>Edit</Button>
            <Button size="sm" variant="ghost" arrow={false}
              onClick={() => act({ action: "delete_comment", commentId: c.id }, "Comment deleted")}>Delete</Button>
          </>
        ) : (
          <Button size="sm" variant="ghost" arrow={false} onClick={() => report("comment", c.id)}>
            <Flag className="size-4" aria-hidden /> Report
          </Button>
        )}
      </div>
      {replyTo === c.id ? (
        <form className="mt-4 grid gap-3" onSubmit={(e) => {
          e.preventDefault();
          act({ action: "comment", postId: post.id, parentCommentId: c.id, body: replyBody }, "Reply posted");
          setReplyBody(""); setReplyTo(null);
        }}>
          <label className="sr-only" htmlFor={`reply-${c.id}`}>Your reply</label>
          <textarea id={`reply-${c.id}`} className={textareaCls} rows={3} value={replyBody}
            onChange={(e) => setReplyBody(e.target.value)} placeholder="Write a helpful reply…" required />
          <div><Button size="sm" type="submit">Post reply</Button></div>
        </form>
      ) : null}
    </Card>
  );

  return (
    <div className="grid gap-6">
      <Link href="/discussions" className="text-sm text-grey hover:text-lime">← All discussions</Link>
      <Card>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={post.post_type === "question" ? "lime" : "chip"}>
            {post.post_type === "question" ? "Question" : "Discussion"}
          </Badge>
          <Badge variant="outline">{CATEGORY_LABELS[post.category as keyof typeof CATEGORY_LABELS] ?? post.category}</Badge>
          <span className="ml-auto text-xs text-grey">
            {post.authorName} · {new Date(post.created_at).toLocaleString("en-IN")}
          </span>
        </div>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{post.title}</h1>
        <p className="mt-4 whitespace-pre-wrap text-[15px] leading-relaxed text-body">{post.body}</p>
        {post.tags.length ? (
          <p className="mt-4 flex flex-wrap gap-2">{post.tags.map((t) => <Badge key={t} variant="outline">#{t}</Badge>)}</p>
        ) : null}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <Button size="sm" variant="ghost" arrow={false} aria-pressed={post.likedByMe}
            onClick={() => act({ action: "toggle_like", targetType: "post", targetId: post.id }, post.likedByMe ? "Like removed" : "Liked")}>
            <Heart className={`size-4 ${post.likedByMe ? "fill-lime text-lime" : ""}`} aria-hidden /> {post.likeCount}
          </Button>
          <Button size="sm" variant="ghost" arrow={false} aria-pressed={post.savedByMe}
            onClick={() => act({ action: "toggle_save", postId: post.id }, post.savedByMe ? "Removed from saved" : "Saved")}>
            <Bookmark className={`size-4 ${post.savedByMe ? "fill-lime text-lime" : ""}`} aria-hidden />
            {post.savedByMe ? "Saved" : "Save"}
          </Button>
          {post.mine ? (
            <Button size="sm" variant="ghost" arrow={false} onClick={async () => {
              try {
                await api(`/api/v1/discussions/${post.id}`, { method: "DELETE" });
                toast.success("Post deleted"); router.push("/discussions");
              } catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); }
            }}>Delete post</Button>
          ) : (
            <>
              <label className="sr-only" htmlFor="report-reason">Report reason</label>
              <select id="report-reason" className={selectCls} value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}>
                <option value="spam">Spam</option>
                <option value="abuse">Abuse</option>
                <option value="misinformation">Misinformation</option>
                <option value="personal_data">Personal data</option>
                <option value="other">Other</option>
              </select>
              <Button size="sm" variant="ghost" arrow={false} onClick={() => report("post", post.id)}>
                <Flag className="size-4" aria-hidden /> Report
              </Button>
            </>
          )}
        </div>
      </Card>

      <h2 className="text-2xl font-semibold text-ink">
        {post.post_type === "question" ? "Answers" : "Comments"} ({comments.length})
      </h2>
      {top.length ? top.map((c) => (
        <React.Fragment key={c.id}>
          {commentCard(c)}
          {replies(c.id).map((r) => commentCard(r, true))}
        </React.Fragment>
      )) : <EmptyState title="No comments yet" description="Share what you know — display name only, private details never shown." />}

      <Card>
        <h3 className="text-lg font-semibold text-ink">
          {post.post_type === "question" ? "Your answer" : "Add a comment"}
        </h3>
        <form className="mt-4 grid gap-3" onSubmit={(e) => {
          e.preventDefault();
          act({ action: "comment", postId: post.id, body }, "Posted");
          setBody("");
        }}>
          <label className="sr-only" htmlFor="new-comment">Comment</label>
          <textarea id="new-comment" className={textareaCls} rows={4} value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Be specific and kind. No personal data, at most 2 links." required />
          <div><Button size="plain" type="submit">Post comment</Button></div>
        </form>
      </Card>
    </div>
  );
}
