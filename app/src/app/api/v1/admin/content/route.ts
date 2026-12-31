import { ApiError, authorNames, errResponse, parseBody } from "@/lib/phase08/server";
import { fieldErrors } from "@/lib/phase08/validation";
import { audit, requireAdmin, throwDb } from "@/lib/phase10/server";
import { adminContentActionSchema } from "@/lib/phase10/validation";
export const dynamic = "force-dynamic";

const TABLES = {
  post: "community_posts",
  comment: "comments",
  experience: "interview_experiences",
} as const;

/** Recent community content for moderation (incl. removed). */
export async function GET(req: Request) {
  try {
    const { supabase } = await requireAdmin(req);
    const [posts, comments, experiences] = await Promise.all([
      supabase
        .from("community_posts")
        .select("id, author_id, title, category, post_type, status, created_at")
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("comments")
        .select("id, author_id, body, status, post_id, experience_id, created_at")
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("interview_experiences")
        .select("id, author_id, company, role, status, created_at")
        .order("created_at", { ascending: false })
        .limit(50),
    ]);
    if (posts.error) throwDb(posts.error);
    const names = await authorNames(supabase, [
      ...(posts.data ?? []).map((p) => p.author_id),
      ...(comments.data ?? []).map((c) => c.author_id),
      ...(experiences.data ?? []).map((e) => e.author_id),
    ]);
    const withName = <T extends { author_id: string }>(rows: T[] | null) =>
      (rows ?? []).map((r) => ({ ...r, authorName: names.get(r.author_id) ?? "Student" }));
    return Response.json({
      posts: withName(posts.data),
      comments: withName(comments.data),
      experiences: withName(experiences.data),
    });
  } catch (e) {
    return errResponse(e);
  }
}

/** Remove/restore post, comment or experience + audit log. */
export async function POST(req: Request) {
  try {
    const { supabase, userId: adminId } = await requireAdmin(req);
    const parsed = adminContentActionSchema.safeParse(await parseBody(req));
    if (!parsed.success)
      throw new ApiError(400, "validation", "Invalid moderation action.", fieldErrors(parsed.error));
    const { targetType, targetId, action, reason } = parsed.data;
    const { data, error } = await supabase
      .from(TABLES[targetType])
      .update({ status: action === "remove" ? "removed" : "published" })
      .eq("id", targetId)
      .select("id, status")
      .maybeSingle();
    if (error) throwDb(error);
    if (!data) throw new ApiError(404, "not_found", "Content not found.");
    await audit(
      supabase,
      adminId,
      action === "remove" ? "content_remove" : "content_restore",
      targetType,
      targetId,
      {},
      reason ?? null,
    );
    return Response.json({ ok: true, status: data.status });
  } catch (e) {
    return errResponse(e);
  }
}
