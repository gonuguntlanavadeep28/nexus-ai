import {
  ApiError,
  enforceDailyLimit,
  errResponse,
  parseBody,
  requireUser,
} from "@/lib/phase08/server";
import { commentSchema, fieldErrors } from "@/lib/phase08/validation";
import { isAdminUser, throwDb } from "@/lib/phase10/server";
import { discussionActionSchema } from "@/lib/phase10/validation";
export const dynamic = "force-dynamic";

/**
 * Discussion actions: comment/reply, edit/delete comment, like post/comment,
 * save post, accept answer (question owner), report post/comment.
 * Notifications are created by DB triggers (migration 0009), not the client.
 */
export async function POST(req: Request) {
  try {
    const { supabase, userId } = await requireUser(req);
    const parsed = discussionActionSchema.safeParse(await parseBody(req));
    if (!parsed.success)
      throw new ApiError(400, "validation", "Invalid action.", fieldErrors(parsed.error));
    const v = parsed.data;

    if (v.action === "comment") {
      const body = commentSchema.safeParse({ body: v.body });
      if (!body.success)
        throw new ApiError(400, "validation", "Comment is invalid.", fieldErrors(body.error));
      const { data: post } = await supabase
        .from("community_posts")
        .select("id, status")
        .eq("id", v.postId)
        .maybeSingle();
      if (!post || post.status !== "published")
        throw new ApiError(404, "not_found", "Post not found.");
      let parentId: string | null = null;
      if (v.parentCommentId) {
        const { data: parent } = await supabase
          .from("comments")
          .select("id, post_id, parent_comment_id, status")
          .eq("id", v.parentCommentId)
          .maybeSingle();
        if (!parent || parent.post_id !== v.postId || parent.status !== "published")
          throw new ApiError(400, "validation", "Parent comment not found on this post.");
        // One reply level: replying to a reply attaches to its parent.
        parentId = parent.parent_comment_id ?? parent.id;
      }
      await enforceDailyLimit(supabase, "comments", "author_id", userId, 20, "comments");
      const { data: dup } = await supabase
        .from("comments")
        .select("id")
        .eq("author_id", userId)
        .eq("post_id", v.postId)
        .eq("body", body.data.body)
        .gte("created_at", new Date(Date.now() - 3600000).toISOString())
        .limit(1);
      if (dup?.length) throw new ApiError(409, "duplicate", "Duplicate comment.");
      const { data, error } = await supabase
        .from("comments")
        .insert({
          author_id: userId,
          target_type: "post",
          post_id: v.postId,
          parent_comment_id: parentId,
          body: body.data.body,
        })
        .select("*")
        .single();
      if (error) throwDb(error);
      return Response.json({ comment: data }, { status: 201 });
    }

    if (v.action === "edit_comment" || v.action === "delete_comment") {
      const { data: c } = await supabase
        .from("comments")
        .select("author_id")
        .eq("id", v.commentId)
        .maybeSingle();
      if (!c) throw new ApiError(404, "not_found", "Comment not found.");
      if (c.author_id !== userId && !(await isAdminUser(supabase, userId)))
        throw new ApiError(403, "forbidden", "Only the owner or a moderator can change this comment.");
      if (v.action === "delete_comment") {
        const { error } = await supabase.from("comments").delete().eq("id", v.commentId);
        if (error) throwDb(error);
        return Response.json({ deleted: true });
      }
      const body = commentSchema.safeParse({ body: v.body });
      if (!body.success)
        throw new ApiError(400, "validation", "Comment is invalid.", fieldErrors(body.error));
      const { data, error } = await supabase
        .from("comments")
        .update({ body: body.data.body })
        .eq("id", v.commentId)
        .select("*")
        .single();
      if (error) throwDb(error);
      return Response.json({ comment: data });
    }

    if (v.action === "toggle_like" || v.action === "toggle_save") {
      const table = v.action === "toggle_like" ? "likes" : "saves";
      const targetType = v.action === "toggle_like" ? v.targetType : "post";
      const targetId = v.action === "toggle_like" ? v.targetId : v.postId;
      const { data: existing } = await supabase
        .from(table)
        .select("target_id")
        .eq("user_id", userId)
        .eq("target_type", targetType)
        .eq("target_id", targetId)
        .maybeSingle();
      if (existing) {
        const { error } = await supabase
          .from(table)
          .delete()
          .eq("user_id", userId)
          .eq("target_type", targetType)
          .eq("target_id", targetId);
        if (error) throwDb(error);
        return Response.json({ active: false });
      }
      const { error } = await supabase
        .from(table)
        .insert({ user_id: userId, target_type: targetType, target_id: targetId });
      if (error) throwDb(error);
      return Response.json({ active: true });
    }

    if (v.action === "accept_answer") {
      const { data: post } = await supabase
        .from("community_posts")
        .select("author_id, post_type")
        .eq("id", v.postId)
        .maybeSingle();
      if (!post) throw new ApiError(404, "not_found", "Post not found.");
      if (post.author_id !== userId)
        throw new ApiError(403, "forbidden", "Only the question author can accept an answer.");
      if (post.post_type !== "question")
        throw new ApiError(400, "validation", "Only questions can have an accepted answer.");
      if (v.commentId) {
        const { data: c } = await supabase
          .from("comments")
          .select("id, post_id, parent_comment_id")
          .eq("id", v.commentId)
          .maybeSingle();
        if (!c || c.post_id !== v.postId || c.parent_comment_id)
          throw new ApiError(400, "validation", "Answer must be a top-level comment on this question.");
      }
      const { error } = await supabase
        .from("community_posts")
        .update({ accepted_comment_id: v.commentId })
        .eq("id", v.postId);
      if (error) throwDb(error);
      return Response.json({ acceptedCommentId: v.commentId });
    }

    // report
    const { z } = await import("zod");
    const rep = z
      .object({
        reason: z.enum(["spam", "abuse", "misinformation", "personal_data", "other"]),
        details: z.string().max(1000).optional().nullable(),
      })
      .safeParse({ reason: v.reason, details: v.details ?? null });
    if (!rep.success)
      throw new ApiError(400, "validation", "Report is invalid.", fieldErrors(rep.error));
    await enforceDailyLimit(supabase, "reports", "reporter_id", userId, 10, "reports");
    const { data, error } = await supabase
      .from("reports")
      .insert({
        reporter_id: userId,
        target_type: v.targetType,
        target_id: v.targetId,
        reason: rep.data.reason,
        details: rep.data.details || null,
      })
      .select("*")
      .single();
    if (error) {
      if (/duplicate|unique/i.test(error.message))
        throw new ApiError(409, "duplicate", "You already reported this. A moderator will review it.");
      throwDb(error);
    }
    return Response.json({ report: data }, { status: 201 });
  } catch (e) {
    return errResponse(e);
  }
}
