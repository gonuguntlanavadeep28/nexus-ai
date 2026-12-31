import { errResponse, optionalClient } from "@/lib/phase08/server";
export const dynamic = "force-dynamic";

/** GET /api/v1/colleges?q=&state=&branch=&course=&type=&sort=name|state — guest allowed. */
export async function GET(req: Request) {
  try {
    const { supabase, userId } = await optionalClient(req);
    const p = new URL(req.url).searchParams;
    const q = (p.get("q") ?? "").slice(0, 80).replace(/[%_,();:*\\"']/g, " ").trim();
    const state = p.get("state")?.slice(0, 60), type = p.get("type")?.slice(0, 30);
    const branch = p.get("branch")?.slice(0, 60), course = p.get("course")?.slice(0, 60);
    const sort = p.get("sort") === "state" ? "state" : "name";

    let query = supabase.from("colleges").select("*").eq("is_published", true)
      .order(sort).limit(100);
    if (q) query = query.or(`name.ilike.%${q}%,city.ilike.%${q}%`);
    if (state) query = query.eq("state", state);
    if (type) query = query.eq("type", type);
    const { data: colleges, error } = await query;
    if (error) {
      // Pre-0007 grants/seed: honest empty state, never fabricated rows.
      if (/permission denied|does not exist/i.test(error.message))
        return Response.json({ colleges: [], states: [], guest: !userId,
          warning: "College data not applied yet (migration 0007 + seed pending)." });
      throw error;
    }
    let rows = colleges ?? [];

    const { data: courses } = await supabase.from("college_courses")
      .select("college_id,name,branch,level,total_fee_inr").limit(1000);
    const byCollege = new Map<string, NonNullable<typeof courses>>();
    for (const c of courses ?? []) {
      const a = byCollege.get(c.college_id) ?? []; a.push(c); byCollege.set(c.college_id, a);
    }
    if (branch || course) {
      rows = rows.filter((col) => (byCollege.get(col.id) ?? []).some((c) =>
        (!branch || (c.branch ?? c.name).toLowerCase().includes(branch.toLowerCase())) &&
        (!course || c.name.toLowerCase().includes(course.toLowerCase()) || c.level === course.toLowerCase())));
    }
    let saved = new Set<string>();
    if (userId) {
      const { data } = await supabase.from("saved_colleges").select("college_id").eq("user_id", userId);
      saved = new Set((data ?? []).map((r) => r.college_id));
    }
    const states = [...new Set(rows.map((r) => r.state))].sort();
    return Response.json({
      colleges: rows.map((r) => ({ ...r, saved: saved.has(r.id),
        courses: (byCollege.get(r.id) ?? []).map((c) => c.name) })),
      states, guest: !userId,
    });
  } catch (e) { return errResponse(e); }
}
