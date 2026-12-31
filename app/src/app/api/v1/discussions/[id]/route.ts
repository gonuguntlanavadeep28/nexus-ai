import {
  ApiError,
  authorNames,
  errResponse,
  parseBody,
  requireUser,
  requireUuid,
} from "@/lib/phase08/server";
import { fieldErrors } from "@/lib/phase08/validation";
import { isAdminUser, targetCounts, throwDb } from "@/lib/phase10/server";
import { postPatchSchema } from "@/lib/phase10/validation";
export const dynamic = "force-dynamic";

const POST_COLS =
  "id, author_id, title, body, tags, category, post_type, status, accepted_comment_id, created_at, updated_at";

async function loadPost(
  supabase: Awaited<ReturnType<typeof requireUser>>["supabase"],
  id: string,
) {
  requireUuid(id, "Post");
  const { data, error } = await supabase
    .from("community_posts")
    .select(POST_COLS)
    .eq("id", id)
    .maybeSingle();
  if (error) throwDb(error);
  return data;
}

/** GET post + threaded comments (one reply level). */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { supabase, userId } = await requireUser(req);
    const { id } = await params;
    const post = await loadPost(supabase, id);
    if (!post) throw new ApiError(404, "not_found", "Post not found.");
    const admin = await isAdminUser(supabase, userId);
    if (post.status !== "published" && post.author_id !== userId && !admin)
      throw new ApiError(404, "not_found", "Post not found.");

    const { data: comments, error } = await supabase
      .from("comments")
      .select("id, author_id, post_id, parent_comment_id, body, status, created_at, updated_at")
      .eq("post_id", id)
      .order("created_at", { ascending: true })
      .limit(300);
    if (error) throwDb(error);
    const visible = (comments ?? []).filter(
      (c) => c.status === "published" || c.author_id === userId || admin,
    );
    const [names, postLikes, postSaves, commentLikes] = await Promise.all([
      authorNames(supabase, [post.author_id, ...visible.map((c) => c.author_id)]),
      targetCounts(supabase, "likes", "post", [id], userId),
      targetCounts(supabase, "saves", "post", [id], userId),
      targetCounts(supabase, "likes", "comment", visible.map((c) => c.id), userId),
    ]);
    return Response.json({
      post: {
        ...post,
        authorName: names.get(post.author_id) ?? "Student",
        likeCount: postLikes.get(id)?.count ?? 0,
        likedByMe: postLikes.get(id)?.mine ?? false,
        savedByMe: postSaves.get(id)?.mine ?? false,
        mine: post.author_id === userId,
      },
      comments: visible.map((c) => ({
        ...c,
        authorName: names.get(c.author_id) ?? "Student",
        likeCount: commentLikes.get(c.id)?.count ?? 0,
        likedByMe: commentLikes.get(c.id)?.mine ?? false,
        mine: c.author_id === userId,
        accepted: post.accepted_comment_id === c.id,
      })),
    });
  } catch (e) {
    return errResponse(e);
  }
}

/** PATCH edit own post (admin may edit for moderation). */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { supabase, userId } = await requireUser(req);
    const { id } = await params;
    const parsed = postPatchSchema.safeParse(await parseBody(req));
    if (!parsed.success || !Object.keys(parsed.data).length)
      throw new ApiError(400, "validation", "Nothing valid to update.", fieldErrors(parsed.error ?? ({} as never)));
    const post = await loadPost(supabase, id);
    if (!post) throw new ApiError(404, "not_found", "Post not found.");
    if (post.author_id !== userId && !(await isAdminUser(supabase, userId)))
      throw new ApiError(403, "forbidden", "Only the author or a moderator can edit this post.");
    const v = parsed.data;
    const patch: Record<string, unknown> = {};
    if (v.title !== undefined) patch.title = v.title;
    if (v.body !== undefined) patch.body = v.body;
    if (v.category !== undefined) patch.category = v.category;
    if (v.postType !== undefined) patch.post_type = v.postType;
    if (v.tags !== undefined) patch.tags = [...new Set(v.tags)];
    const { data, error } = await supabase
      .from("community_posts")
      .update(patch)
      .eq("id", id)
      .select(POST_COLS)
      .single();
    if (error) throwDb(error);
    return Response.json({ post: data });
  } catch (e) {
    return errResponse(e);
  }
}

/** DELETE own post (admin may delete for moderation). */
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { supabase, userId } = await requireUser(req);
    const { id } = await params;
    const post = await loadPost(supabase, id);
    if (!post) throw new ApiError(404, "not_found", "Post not found.");
    if (post.author_id !== userId && !(await isAdminUser(supabase, userId)))
      throw new ApiError(403, "forbidden", "Only the author or a moderator can delete this post.");
    const { error } = await supabase.from("community_posts").delete().eq("id", id);
    if (error) throwDb(error);
    return Response.json({ deleted: true });
  } catch (e) {
    return errResponse(e);
  }
}
