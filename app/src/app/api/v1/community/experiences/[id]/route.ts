import { ApiError, authorNames, errResponse, parseBody, requireUser, requireUuid } from "@/lib/phase08/server";
import { experienceSchema, fieldErrors } from "@/lib/phase08/validation";
export const dynamic = "force-dynamic";

async function load(req: Request, id: string) {
  requireUuid(id, "Experience");
  const ctx = await requireUser(req);
  const { data } = await ctx.supabase.from("interview_experiences").select("*").eq("id", id).maybeSingle();
  if (!data) throw new ApiError(404, "not_found", "Experience not found.");
  return { ...ctx, exp: data };
}
async function isAdmin(supabase: Awaited<ReturnType<typeof requireUser>>["supabase"], userId: string) {
  const { data } = await supabase.from("profiles").select("role").eq("id", userId).maybeSingle();
  return data?.role === "admin";
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { supabase, userId, exp } = await load(req, (await params).id);
    const [{ data: comments }, { data: questions }, { data: likes }, { data: myLike }, { data: mySave }] =
      await Promise.all([
        supabase.from("comments").select("*").eq("experience_id", exp.id).eq("status", "published").order("created_at"),
        supabase.from("experience_questions").select("*").eq("experience_id", exp.id).eq("status", "published").order("created_at"),
        supabase.from("likes").select("target_id").eq("target_type", "experience").eq("target_id", exp.id),
        supabase.from("likes").select("target_id").eq("user_id", userId).eq("target_type", "experience").eq("target_id", exp.id).maybeSingle(),
        supabase.from("saves").select("target_id").eq("user_id", userId).eq("target_type", "experience").eq("target_id", exp.id).maybeSingle(),
      ]);
    const names = await authorNames(supabase, [exp.author_id, ...(comments ?? []).map((c) => c.author_id)]);
    const { data: savedQs } = await supabase.from("saves").select("target_id")
      .eq("user_id", userId).eq("target_type", "question");
    const savedQ = new Set((savedQs ?? []).map((s) => s.target_id));
    return Response.json({
      experience: { ...exp, description: exp.description ?? exp.tips ?? null,
        author_name: names.get(exp.author_id) ?? "Student", like_count: likes?.length ?? 0,
        liked: Boolean(myLike), saved: Boolean(mySave), is_mine: exp.author_id === userId },
      comments: (comments ?? []).map((c) => ({ ...c, author_name: names.get(c.author_id) ?? "Student", is_mine: c.author_id === userId })),
      questions: (questions ?? []).map((q) => ({ ...q, saved: savedQ.has(q.id) })),
    });
  } catch (e) { return errResponse(e); }
}

/** PATCH — owner or admin/moderator only. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { supabase, userId, exp } = await load(req, (await params).id);
    if (exp.author_id !== userId && !(await isAdmin(supabase, userId)))
      throw new ApiError(403, "forbidden", "Only the owner or a moderator can edit this.");
    const parsed = experienceSchema.safeParse(await parseBody(req));
    if (!parsed.success) throw new ApiError(400, "validation", "Check the highlighted fields.", fieldErrors(parsed.error));
    const v = parsed.data;
    const { data, error } = await supabase.from("interview_experiences").update({
      company: v.company, role: v.role, location: v.location || null,
      interview_date: v.interviewDate || null, difficulty: v.difficulty,
      description: v.description, outcome: v.outcome || null, tips: v.tips || null,
      rounds: v.rounds, questions: v.questions,
    }).eq("id", exp.id).select("*").single();
    if (error) throw error;
    return Response.json({ experience: data });
  } catch (e) { return errResponse(e); }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { supabase, userId, exp } = await load(req, (await params).id);
    if (exp.author_id !== userId && !(await isAdmin(supabase, userId)))
      throw new ApiError(403, "forbidden", "Only the owner or a moderator can delete this.");
    const { error } = await supabase.from("interview_experiences").delete().eq("id", exp.id);
    if (error) throw error;
    return Response.json({ deleted: true });
  } catch (e) { return errResponse(e); }
}
