"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { profileSchema } from "@/lib/validations/profile";
import type { AuthFormState } from "./actions";

const NOT_CONNECTED =
  "Accounts are not connected yet. Your details were not saved — profile saving activates once Supabase is connected.";

function fieldErrorsFrom(error: z.ZodError) {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    fieldErrors[key] ??= issue.message;
  }
  return fieldErrors;
}

/**
 * Saves onboarding/profile. Authorisation comes ONLY from the session:
 * any user_id in the submitted form is ignored, and RLS
 * (student_profiles_all_own, profiles_update_own) enforces ownership in
 * Postgres even if this code were bypassed.
 */
export async function saveProfile(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = profileSchema.safeParse({
    fullName: String(formData.get("fullName") ?? ""),
    educationLevel: String(formData.get("educationLevel") ?? ""),
    degree: String(formData.get("degree") ?? ""),
    branch: String(formData.get("branch") ?? ""),
    college: String(formData.get("college") ?? ""),
    state: String(formData.get("state") ?? ""),
    graduationYear: String(formData.get("graduationYear") ?? ""),
    sscPercentage: String(formData.get("sscPercentage") ?? ""),
    intermediatePercentage: String(formData.get("intermediatePercentage") ?? ""),
    marksValue: String(formData.get("marksValue") ?? ""),
    marksUnit: String(formData.get("marksUnit") ?? "percent"),
    skills: formData.getAll("skills").map(String),
    interests: formData.getAll("interests").map(String),
    preferredRoles: formData.getAll("preferredRoles").map(String),
    careerGoal: String(formData.get("careerGoal") ?? ""),
    weeklyHours: String(formData.get("weeklyHours") ?? ""),
  });
  if (!parsed.success) return { fieldErrors: fieldErrorsFrom(parsed.error) };
  if (!isSupabaseConfigured) return { error: NOT_CONNECTED };

  const supabase = await createClient();
  if (!supabase) return { error: NOT_CONNECTED };
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/onboarding");

  const values = parsed.data;
  const now = new Date().toISOString();

  const { error: profileError } = await supabase
    .from("profiles")
    .update({ display_name: values.fullName })
    .eq("id", user.id);
  if (profileError) return { error: "Could not save your profile. Please try again." };

  const { data: existing } = await supabase
    .from("student_profiles")
    .select("onboarding_completed_at")
    .eq("user_id", user.id)
    .maybeSingle();

  const { error: studentError } = await supabase.from("student_profiles").upsert(
    {
      user_id: user.id,
      education_level: values.educationLevel,
      degree: values.degree ?? null,
      branch: values.branch ?? null,
      college_name: values.college ?? null,
      state: values.state ?? null,
      graduation_year: values.graduationYear ?? null,
      ssc_percentage: values.sscPercentage ?? null,
      intermediate_percentage: values.intermediatePercentage ?? null,
      marks_value: values.marksValue ?? null,
      marks_unit: values.marksValue !== undefined ? values.marksUnit : null,
      skills: values.skills,
      interests: values.interests,
      preferred_roles: values.preferredRoles,
      career_goal: values.careerGoal ?? null,
      weekly_hours: values.weeklyHours ?? null,
      onboarding_completed_at: existing?.onboarding_completed_at ?? now,
    },
    { onConflict: "user_id" },
  );
  if (studentError) return { error: "Could not save your details. Please try again." };

  // Best-effort recent-activity entry (own-row RLS policy, migration 0005).
  await supabase.from("activity_events").insert({
    user_id: user.id,
    event_type: existing?.onboarding_completed_at ? "profile_updated" : "onboarding_completed",
    metadata: {},
  });

  revalidatePath("/dashboard");
  revalidatePath("/profile");
  redirect("/dashboard");
}

const milestoneSchema = z.object({
  title: z.string().trim().min(3, "Describe the milestone").max(120, "Keep it under 120 characters"),
  targetDate: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value ? value : undefined))
    .refine((value) => value === undefined || /^\d{4}-\d{2}-\d{2}$/.test(value), "Pick a valid date"),
});

export async function addMilestone(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = milestoneSchema.safeParse({
    title: String(formData.get("title") ?? ""),
    targetDate: String(formData.get("targetDate") ?? ""),
  });
  if (!parsed.success) return { fieldErrors: fieldErrorsFrom(parsed.error) };
  if (!isSupabaseConfigured) return { error: NOT_CONNECTED };

  const supabase = await createClient();
  if (!supabase) return { error: NOT_CONNECTED };
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/dashboard");

  const { error } = await supabase.from("learning_goals").insert({
    user_id: user.id,
    title: parsed.data.title,
    target_date: parsed.data.targetDate ?? null,
  });
  if (error) return { error: "Could not add that milestone. Please try again." };

  await supabase.from("activity_events").insert({
    user_id: user.id,
    event_type: "milestone_added",
    metadata: { title: parsed.data.title },
  });
  revalidatePath("/dashboard");
  return { message: "Milestone added." };
}

/** Toggle own milestone. The user_id filter + RLS both enforce ownership. */
export async function toggleMilestone(formData: FormData) {
  if (!isSupabaseConfigured) return;
  const supabase = await createClient();
  if (!supabase) return;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/dashboard");

  const id = String(formData.get("id") ?? "");
  const done = String(formData.get("done") ?? "") === "true";
  if (!z.uuid().safeParse(id).success) return;

  await supabase
    .from("learning_goals")
    .update({ status: done ? "active" : "completed" })
    .eq("id", id)
    .eq("user_id", user.id);
  revalidatePath("/dashboard");
}
