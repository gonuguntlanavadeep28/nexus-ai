import { ApiError, authorNames, enforceDailyLimit, errResponse, parseBody, requireUser } from "@/lib/phase08/server";
import { experienceSchema, fieldErrors } from "@/lib/phase08/validation";
export const dynamic = "force-dynamic";

/** GET feed (auth) with company/role/difficulty filters; ?mine=1, ?saved=1 */
export async function GET(req: Request) {
  try {
    const { supabase, userId } = await requireUser(req);
    const p = new URL(req.url).searchParams;
    let query = supabase.from("interview_experiences").select("*")
      .eq("status", "published").order("created_at", { ascending: false }).limit(50);
    const company = p.get("company")?.slice(0, 80), role = p.get("role")?.slice(0, 80);
    const difficulty = p.get("difficulty");
    if (company) query = query.ilike("company", `%${company.replace(/[%_]/g, "")}%`);
    if (role) query = query.ilike("role", `%${role.replace(/[%_]/g, "")}%`);
    if (difficulty) query = query.eq("difficulty", difficulty);
    if (p.get("mine")) query = supabase.from("interview_experiences").select("*")
      .eq("author_id", userId).order("created_at", { ascending: false }).limit(50);
    const { data, error } = await query;
    if (error) throw error;
    let rows = data ?? [];
    if (p.get("saved")) {
      const { data: saves } = await supabase.from("saves").select("target_id")
        .eq("user_id", userId).eq("target_type", "experience");
      const ids = new Set((saves ?? []).map((s) => s.target_id));
      rows = rows.filter((r) => ids.has(r.id));
    }
    const names = await authorNames(supabase, rows.map((r) => r.author_id));
    const ids = rows.map((r) => r.id);
    const [{ data: likes }, { data: myLikes }, { data: comments }] = await Promise.all([
      supabase.from("likes").select("target_id").eq("target_type", "experience").in("target_id", ids),
      supabase.from("likes").select("target_id").eq("user_id", userId).eq("target_type", "experience").in("target_id", ids),
      supabase.from("comments").select("experience_id").eq("status", "published").in("experience_id", ids),
    ]);
    const count = (arr: { target_id?: string; experience_id?: string }[] | null, k: "target_id" | "experience_id") => {
      const m = new Map<string, number>();
      for (const r of arr ?? []) { const v = r[k]; if (v) m.set(v, (m.get(v) ?? 0) + 1); }
      return m;
    };
    const lc = count(likes, "target_id"), cc = count(comments, "experience_id");
    const mine = new Set((myLikes ?? []).map((r) => r.target_id));
    return Response.json({ experiences: rows.map((r) => ({ ...r,
      description: r.description ?? r.tips ?? null,
      author_name: names.get(r.author_id) ?? "Student",
      like_count: lc.get(r.id) ?? 0, comment_count: cc.get(r.id) ?? 0,
      liked: mine.has(r.id), is_mine: r.author_id === userId })) });
  } catch (e) { return errResponse(e); }
}

/** POST create experience. Rate limit 3/day + duplicate check. */
export async function POST(req: Request) {
  try {
    const { supabase, userId } = await requireUser(req);
    const parsed = experienceSchema.safeParse(await parseBody(req));
    if (!parsed.success) throw new ApiError(400, "validation", "Check the highlighted fields.", fieldErrors(parsed.error));
    const v = parsed.data;
    await enforceDailyLimit(supabase, "interview_experiences", "author_id", userId, 3, "interview experiences");
    const { data: dup } = await supabase.from("interview_experiences").select("id")
      .eq("author_id", userId).ilike("company", v.company).ilike("role", v.role)
      .gte("created_at", new Date(Date.now() - 86400000).toISOString()).limit(1);
    if (dup?.length) throw new ApiError(409, "duplicate", "You already posted this company + role in the last 24 hours.");
    const row = { author_id: userId, company: v.company, role: v.role, location: v.location || null,
      interview_date: v.interviewDate || null, difficulty: v.difficulty, description: v.description,
      outcome: v.outcome || null, tips: v.tips || null, rounds: v.rounds, questions: v.questions };
    let { data, error } = await supabase.from("interview_experiences").insert(row).select("*").single();
    let warning: string | undefined;
    if (error && /interview_date|difficulty|description|questions|column/i.test(error.message)) {
      // Pre-0007 fallback: keep content in legacy columns.
      const legacy = { author_id: userId, company: v.company, role: v.role, location: v.location || null,
        outcome: v.outcome || null, tips: v.description, rounds: v.rounds };
      ({ data, error } = await supabase.from("interview_experiences").insert(legacy).select("*").single());
      warning = "Saved with legacy fields — apply migration 0007 for date/difficulty/questions.";
    }
    if (error || !data) throw error ?? new Error("insert failed");
    // Publish questions as rows (best effort pre-0007).
    if (v.questions.length) {
      await supabase.from("experience_questions").insert(
        v.questions.map((q) => ({ experience_id: data.id, author_id: userId, question: q.question, topic: q.topic || null })));
    }
    return Response.json({ experience: data, warning }, { status: 201 });
  } catch (e) { return errResponse(e); }
}
