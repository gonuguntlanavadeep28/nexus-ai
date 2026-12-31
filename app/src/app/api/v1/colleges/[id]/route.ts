import { ApiError, eligibilityEstimate, errResponse, optionalClient } from "@/lib/phase08/server";
export const dynamic = "force-dynamic";

/** GET /api/v1/colleges/[id-or-slug] — detail + eligibility estimate. Guest allowed. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { supabase, userId } = await optionalClient(req);
    const { id } = await params;
    const isUuid = /^[0-9a-f-]{36}$/i.test(id);
    const { data: college } = await supabase.from("colleges").select("*")
      .eq(isUuid ? "id" : "slug", id).eq("is_published", true).maybeSingle();
    if (!college) throw new ApiError(404, "not_found", "College not found.");
    const [courses, placements, rankings] = await Promise.all([
      supabase.from("college_courses").select("*").eq("college_id", college.id).order("name"),
      supabase.from("college_placements").select("*").eq("college_id", college.id).order("year", { ascending: false }),
      supabase.from("college_rankings").select("*").eq("college_id", college.id).order("year", { ascending: false }),
    ]);
    let saved = false, student = null;
    if (userId) {
      const [s, st] = await Promise.all([
        supabase.from("saved_colleges").select("college_id").eq("user_id", userId).eq("college_id", college.id).maybeSingle(),
        supabase.from("student_profiles").select("marks_value,marks_unit,intermediate_percentage,branch,state").eq("user_id", userId).maybeSingle(),
      ]);
      saved = Boolean(s.data); student = st.data;
    }
    return Response.json({ college: { ...college, courses: courses.data ?? [],
      placements: placements.data ?? [], rankings: rankings.data ?? [], saved },
      eligibility: eligibilityEstimate(student, college, courses.data ?? []) });
  } catch (e) { return errResponse(e); }
}
