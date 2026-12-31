import { ApiError, errResponse, parseBody, requireUser } from "@/lib/phase08/server";
import { fieldErrors } from "@/lib/phase08/validation";
import { throwDb } from "@/lib/phase10/server";
import { notificationActionSchema } from "@/lib/phase10/validation";
export const dynamic = "force-dynamic";

/**
 * In-app notifications (no email yet — labelled in UI). Rows are created by
 * DB triggers (comment/reply/like/moderation) and the learning-reminder RPC;
 * clients can only read/mark/delete their OWN rows (RLS own-row).
 */
export async function GET(req: Request) {
  try {
    const { supabase, userId } = await requireUser(req);
    const { data, error } = await supabase
      .from("notifications")
      .select("id, type, title, body, link_path, read_at, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throwDb(error);
    const rows = data ?? [];
    return Response.json({
      notifications: rows,
      unread: rows.filter((n) => !n.read_at).length,
    });
  } catch (e) {
    return errResponse(e);
  }
}

export async function POST(req: Request) {
  try {
    const { supabase, userId } = await requireUser(req);
    const parsed = notificationActionSchema.safeParse(await parseBody(req));
    if (!parsed.success)
      throw new ApiError(400, "validation", "Invalid action.", fieldErrors(parsed.error));
    const v = parsed.data;

    if (v.action === "mark_read") {
      const { data, error } = await supabase
        .from("notifications")
        .update({ read_at: new Date().toISOString() })
        .eq("id", v.id)
        .eq("user_id", userId)
        .select("id");
      if (error) throwDb(error);
      if (!data?.length) throw new ApiError(404, "not_found", "Notification not found.");
      return Response.json({ ok: true });
    }
    if (v.action === "mark_all_read") {
      const { error } = await supabase
        .from("notifications")
        .update({ read_at: new Date().toISOString() })
        .eq("user_id", userId)
        .is("read_at", null);
      if (error) throwDb(error);
      return Response.json({ ok: true });
    }

    // generate_reminders: honest in-app learning reminder from real progress.
    // Deduped per IST day via the RPC; no email/push is sent.
    const todayIst = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    const [{ data: roadmap }, { data: goals }] = await Promise.all([
      supabase
        .from("roadmaps")
        .select("id, goal")
        .eq("user_id", userId)
        .eq("status", "active")
        .maybeSingle(),
      supabase
        .from("learning_goals")
        .select("id, title, target_date")
        .eq("user_id", userId)
        .eq("status", "active")
        .order("target_date", { ascending: true })
        .limit(5),
    ]);
    let created = 0;
    const remind = async (title: string, body: string, link: string, key: string) => {
      const { error } = await supabase.rpc("create_learning_reminder", {
        p_title: title,
        p_body: body,
        p_link: link,
        p_dedupe: key,
      });
      if (error) throwDb(error);
      created += 1;
    };
    if (roadmap) {
      const { data: milestones } = await supabase
        .from("roadmap_milestones")
        .select("title, status")
        .eq("roadmap_id", roadmap.id)
        .neq("status", "done")
        .order("position", { ascending: true })
        .limit(1);
      const next = milestones?.[0];
      if (next)
        await remind(
          "Learning reminder: your next roadmap step",
          `Next up for "${roadmap.goal}": ${next.title}. Small daily progress beats weekend cramming.`,
          "/roadmap",
          `learning:roadmap:${todayIst}`,
        );
    }
    for (const g of goals ?? []) {
      if (g.target_date && g.target_date <= todayIst)
        await remind(
          "Learning goal due",
          `"${g.title}" was due ${g.target_date}. Mark it done or reschedule it on your dashboard.`,
          "/dashboard",
          `learning:goal:${g.id}:${todayIst}`,
        );
    }
    if (!created)
      await remind(
        "Learning reminder",
        "No active roadmap yet. Generate a personalised roadmap to get weekly tasks and reminders.",
        "/roadmap",
        `learning:general:${todayIst}`,
      );
    return Response.json({ ok: true, generated: created, emailSent: false });
  } catch (e) {
    return errResponse(e);
  }
}
