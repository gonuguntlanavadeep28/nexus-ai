import { ApiError, errResponse, parseBody } from "@/lib/phase08/server";
import { fieldErrors, moderationSchema } from "@/lib/phase08/validation";
import { audit, requireAdmin, throwDb } from "@/lib/phase10/server";
export const dynamic = "force-dynamic";

const TABLES: Record<string, string> = {
  post: "community_posts",
  comment: "comments",
  experience: "interview_experiences",
};

/** GET unified report queue: discussions, comments, interview experiences. */
export async function GET(req: Request) {
  try {
    const { supabase } = await requireAdmin(req);
    const status = new URL(req.url).searchParams.get("status") ?? "";
    let query = supabase
      .from("reports")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    if (["open", "dismissed", "actioned"].includes(status)) query = query.eq("status", status);
    const { data, error } = await query;
    if (error) throwDb(error);
    return Response.json({ reports: data ?? [] });
  } catch (e) {
    return errResponse(e);
  }
}

/** POST {reportId, action: dismiss|remove_content|restore_content} + audit.
 *  Reporter/author notifications are created by the DB trigger (0009). */
export async function POST(req: Request) {
  try {
    const { supabase, userId } = await requireAdmin(req);
    const parsed = moderationSchema.safeParse(await parseBody(req));
    if (!parsed.success)
      throw new ApiError(400, "validation", "Invalid moderation action.", fieldErrors(parsed.error));
    const { reportId, action } = parsed.data;
    const { data: report } = await supabase
      .from("reports")
      .select("*")
      .eq("id", reportId)
      .maybeSingle();
    if (!report) throw new ApiError(404, "not_found", "Report not found.");
    if (action !== "dismiss") {
      const table = TABLES[report.target_type as string];
      if (!table) throw new ApiError(400, "validation", "Unsupported report target.");
      const { error } = await supabase
        .from(table)
        .update({ status: action === "remove_content" ? "removed" : "published" })
        .eq("id", report.target_id);
      if (error) throwDb(error);
    }
    const { error } = await supabase
      .from("reports")
      .update({
        status: action === "dismiss" ? "dismissed" : "actioned",
        resolved_by: userId,
        resolved_at: new Date().toISOString(),
      })
      .eq("id", reportId);
    if (error) throwDb(error);
    await audit(supabase, userId, action, report.target_type, report.target_id, {
      reportId,
      reason: report.reason,
    });
    return Response.json({ ok: true });
  } catch (e) {
    return errResponse(e);
  }
}
