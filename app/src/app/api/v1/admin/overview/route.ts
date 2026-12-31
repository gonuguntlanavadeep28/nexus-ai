import { errResponse } from "@/lib/phase08/server";
import { requireAdmin } from "@/lib/phase10/server";
export const dynamic = "force-dynamic";

/** Real DB aggregates only — no invented analytics. */
export async function GET(req: Request) {
  try {
    const { supabase } = await requireAdmin(req);
    const count = async (table: string, filter?: (q: never) => never) => {
      let q = supabase.from(table).select("id", { count: "exact", head: true }) as never;
      if (filter) q = filter(q);
      const { count: c, error } = await (q as Promise<{ count: number | null; error: unknown }>);
      return error ? null : (c ?? 0);
    };
    const todayIst = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    const dayStart = `${todayIst}T00:00:00+05:30`;
    const [
      users, admins, suspended, posts, questions, experiences, comments,
      colleges, collegesPublished, openReports, aiToday, aiTotal, notifications,
      recentActions,
    ] = await Promise.all([
      count("profiles"),
      count("profiles", (q) => (q as { eq: (a: string, b: string) => never }).eq("role", "admin")),
      count("profiles", (q) => (q as { eq: (a: string, b: string) => never }).eq("status", "suspended")),
      count("community_posts"),
      count("community_posts", (q) => (q as { eq: (a: string, b: string) => never }).eq("post_type", "question")),
      count("interview_experiences"),
      count("comments"),
      count("colleges"),
      count("colleges", (q) => (q as { eq: (a: string, b: boolean) => never }).eq("is_published", true)),
      count("reports", (q) => (q as { eq: (a: string, b: string) => never }).eq("status", "open")),
      count("ai_usage_events", (q) => (q as { gte: (a: string, b: string) => never }).gte("created_at", dayStart)),
      count("ai_usage_events"),
      count("notifications"),
      supabase
        .from("moderation_actions")
        .select("id, admin_id, action, target_type, target_id, reason, created_at")
        .order("created_at", { ascending: false })
        .limit(20)
        .then((r) => r.data ?? []),
    ]);
    return Response.json({
      stats: {
        users, admins, suspended, posts, questions, experiences, comments,
        colleges, collegesPublished, openReports, aiToday, aiTotal, notifications,
      },
      recentActions,
      generatedAt: new Date().toISOString(),
    });
  } catch (e) {
    return errResponse(e);
  }
}
