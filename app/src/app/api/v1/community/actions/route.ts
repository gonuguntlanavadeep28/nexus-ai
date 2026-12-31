import { z } from "zod";
import { ApiError, enforceDailyLimit, errResponse, parseBody, requireUser } from "@/lib/phase08/server";
import { commentSchema, fieldErrors, reportSchema } from "@/lib/phase08/validation";
export const dynamic = "force-dynamic";

const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("comment"), experienceId: z.string().uuid(), body: z.string() }).strict(),
  z.object({ action: z.literal("delete_comment"), commentId: z.string().uuid() }).strict(),
  z.object({ action: z.literal("toggle_like"), experienceId: z.string().uuid() }).strict(),
  z.object({ action: z.literal("toggle_save"), experienceId: z.string().uuid() }).strict(),
  z.object({ action: z.literal("toggle_save_question"), questionId: z.string().uuid() }).strict(),
  z.object({ action: z.literal("report"), targetType: z.enum(["experience", "comment"]),
    targetId: z.string().uuid(), reason: z.string(), details: z.string().optional().nullable() }).strict(),
]);

export async function POST(req: Request) {
  try {
    const { supabase, userId } = await requireUser(req);
    const parsed = actionSchema.safeParse(await parseBody(req));
    if (!parsed.success) throw new ApiError(400, "validation", "Invalid action.", fieldErrors(parsed.error));
    const v = parsed.data;

    if (v.action === "comment") {
      const body = commentSchema.safeParse({ body: v.body });
      if (!body.success) throw new ApiError(400, "validation", "Comment is invalid.", fieldErrors(body.error));
      await enforceDailyLimit(supabase, "comments", "author_id", userId, 20, "comments");
      const { data: dup } = await supabase.from("comments").select("id").eq("author_id", userId)
        .eq("experience_id", v.experienceId).eq("body", body.data.body)
        .gte("created_at", new Date(Date.now() - 3600000).toISOString()).limit(1);
      if (dup?.length) throw new ApiError(409, "duplicate", "Duplicate comment.");
      const { data, error } = await supabase.from("comments").insert({
        author_id: userId, target_type: "experience", experience_id: v.experienceId, body: body.data.body,
      }).select("*").single();
      if (error) throw error;
      return Response.json({ comment: data }, { status: 201 });
    }
    if (v.action === "delete_comment") {
      const { data: c } = await supabase.from("comments").select("author_id").eq("id", v.commentId).maybeSingle();
      if (!c) throw new ApiError(404, "not_found", "Comment not found.");
      const { data: me } = await supabase.from("profiles").select("role").eq("id", userId).maybeSingle();
      if (c.author_id !== userId && me?.role !== "admin")
        throw new ApiError(403, "forbidden", "Only the owner or a moderator can delete this comment.");
      const { error } = await supabase.from("comments").delete().eq("id", v.commentId);
      if (error) throw error;
      return Response.json({ deleted: true });
    }
    if (v.action === "toggle_like" || v.action === "toggle_save" || v.action === "toggle_save_question") {
      const table = v.action === "toggle_like" ? "likes" : "saves";
      const targetType = v.action === "toggle_save_question" ? "question" : "experience";
      const targetId = v.action === "toggle_save_question" ? v.questionId : v.experienceId;
      const { data: existing } = await supabase.from(table).select("target_id")
        .eq("user_id", userId).eq("target_type", targetType).eq("target_id", targetId).maybeSingle();
      if (existing) {
        const { error } = await supabase.from(table).delete()
          .eq("user_id", userId).eq("target_type", targetType).eq("target_id", targetId);
        if (error) throw error;
        return Response.json({ active: false });
      }
      const { error } = await supabase.from(table)
        .insert({ user_id: userId, target_type: targetType, target_id: targetId });
      if (error) throw error;
      return Response.json({ active: true });
    }
    // report
    const rep = reportSchema.safeParse({ targetType: v.targetType, targetId: v.targetId, reason: v.reason, details: v.details ?? null });
    if (!rep.success) throw new ApiError(400, "validation", "Report is invalid.", fieldErrors(rep.error));
    await enforceDailyLimit(supabase, "reports", "reporter_id", userId, 10, "reports");
    const { data, error } = await supabase.from("reports").insert({
      reporter_id: userId, target_type: rep.data.targetType, target_id: rep.data.targetId,
      reason: rep.data.reason, details: rep.data.details || null,
    }).select("*").single();
    if (error) {
      if (/duplicate|unique/i.test(error.message))
        throw new ApiError(409, "duplicate", "You already reported this. A moderator will review it.");
      throw error;
    }
    return Response.json({ report: data }, { status: 201 });
  } catch (e) { return errResponse(e); }
}
