import { ApiError, errResponse, parseBody } from "@/lib/phase08/server";
import { fieldErrors } from "@/lib/phase08/validation";
import { audit, requireAdmin, throwDb } from "@/lib/phase10/server";
import { adminUserActionSchema } from "@/lib/phase10/validation";
export const dynamic = "force-dynamic";

/**
 * User management. Personal information is minimised: display name, role,
 * status, joined date, onboarding completion. No email, marks, skills or
 * private profile fields are returned to the browser.
 */
export async function GET(req: Request) {
  try {
    const { supabase } = await requireAdmin(req);
    const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 80);
    let query = supabase
      .from("profiles")
      .select("id, display_name, role, status, created_at")
      .order("created_at", { ascending: false })
      .limit(100);
    if (q) query = query.ilike("display_name", `%${q.replace(/[%_]/g, " ")}%`);
    const { data, error } = await query;
    if (error) throwDb(error);
    const users = data ?? [];
    const { data: students } = users.length
      ? await supabase
          .from("student_profiles")
          .select("user_id, onboarding_completed_at")
          .in("user_id", users.map((u) => u.id))
      : { data: [] };
    const onboarded = new Map(
      (students ?? []).map((s) => [s.user_id, Boolean(s.onboarding_completed_at)]),
    );
    return Response.json({
      users: users.map((u) => ({ ...u, onboardingComplete: onboarded.get(u.id) ?? false })),
    });
  } catch (e) {
    return errResponse(e);
  }
}

export async function POST(req: Request) {
  try {
    const { supabase, userId: adminId } = await requireAdmin(req);
    const parsed = adminUserActionSchema.safeParse(await parseBody(req));
    if (!parsed.success)
      throw new ApiError(400, "validation", "Invalid user action.", fieldErrors(parsed.error));
    const { userId, action } = parsed.data;
    const { data: target } = await supabase
      .from("profiles")
      .select("id, display_name, role, status")
      .eq("id", userId)
      .maybeSingle();
    if (!target) throw new ApiError(404, "not_found", "User not found.");

    // Safeguards: never demote/suspend yourself; never remove the last admin.
    if (userId === adminId && (action === "demote" || action === "suspend"))
      throw new ApiError(400, "validation", "You cannot demote or suspend yourself.");
    if (action === "demote" || action === "suspend") {
      if (target.role === "admin") {
        const { count } = await supabase
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .eq("role", "admin")
          .eq("status", "active");
        if ((count ?? 0) <= 1)
          throw new ApiError(400, "validation", "Cannot remove the last active admin.");
      }
    }
    const patch =
      action === "suspend"
        ? { status: "suspended" }
        : action === "reactivate"
          ? { status: "active" }
          : action === "promote"
            ? { role: "admin" }
            : { role: "student" };
    const { data, error } = await supabase
      .from("profiles")
      .update(patch)
      .eq("id", userId)
      .select("id, display_name, role, status, created_at")
      .single();
    if (error) throwDb(error);
    await audit(supabase, adminId, `user_${action}`, "user", userId, {
      before: { role: target.role, status: target.status },
      after: patch,
    });
    return Response.json({ user: data });
  } catch (e) {
    return errResponse(e);
  }
}
