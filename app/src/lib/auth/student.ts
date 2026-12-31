import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { ProfileRow, StudentProfileRow } from "@/lib/supabase/types";

export interface CurrentStudent {
  configured: boolean;
  user: { id: string; email: string | null } | null;
  profile: ProfileRow | null;
  student: StudentProfileRow | null;
  onboardingComplete: boolean;
}

/**
 * Loads the signed-in student using ONLY the session JWT (auth.getUser
 * validates with Supabase Auth) and RLS-governed queries keyed by that
 * user's id. Client-supplied ids are never accepted anywhere.
 *
 * Profile auto-creation: the handle_new_user DB trigger (migration 0002)
 * creates public.profiles on signup — chosen over app-side creation because
 * it also covers users created outside the app and cannot be skipped. The
 * upsert below is only a fallback for rows missing before the trigger
 * existed, guarded by the profiles_insert_own RLS policy (0005).
 */
export const getCurrentStudent = cache(async (): Promise<CurrentStudent> => {
  if (!isSupabaseConfigured) {
    return { configured: false, user: null, profile: null, student: null, onboardingComplete: false };
  }
  const supabase = await createClient();
  if (!supabase) {
    return { configured: false, user: null, profile: null, student: null, onboardingComplete: false };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { configured: true, user: null, profile: null, student: null, onboardingComplete: false };
  }

  // Parallel: profile + student profile in one round-trip window
  // (was sequential waterfall on every page navigation).
  const [{ data: profileData }, { data: student }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle<ProfileRow>(),
    supabase.from("student_profiles").select("*").eq("user_id", user.id).maybeSingle<StudentProfileRow>(),
  ]);
  let profile = profileData;

  if (!profile) {
    const displayName =
      (typeof user.user_metadata?.display_name === "string" &&
        user.user_metadata.display_name.trim()) ||
      user.email?.split("@")[0] ||
      "Student";
    const { data: created } = await supabase
      .from("profiles")
      .insert({ id: user.id, display_name: displayName.slice(0, 60) })
      .select("*")
      .maybeSingle<ProfileRow>();
    profile = created ?? null;
  }

  return {
    configured: true,
    user: { id: user.id, email: user.email ?? null },
    profile,
    student,
    onboardingComplete: Boolean(student?.onboarding_completed_at),
  };
});
