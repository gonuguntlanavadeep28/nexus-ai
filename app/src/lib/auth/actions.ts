"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { env, isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/lib/validations/auth";

export interface AuthFormState {
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string>;
}

const NOT_CONNECTED =
  "Accounts are not connected yet. Sign-in activates once the Supabase project is connected — nothing was submitted or stored.";

function fieldErrorsFrom(error: { issues: { path: PropertyKey[]; message: string }[] }) {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    fieldErrors[key] ??= issue.message;
  }
  return fieldErrors;
}

/** Only same-site paths may be redirect targets (no open redirects). */
function safeNext(value: FormDataEntryValue | null, fallback: string) {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//") && !next.includes("\\") ? next : fallback;
}

async function appOrigin() {
  // Prefer configured canonical URL in production (host-header poisoning guard).
  if (!env.NEXT_PUBLIC_APP_URL.includes("localhost")) return env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  const headerStore = await headers();
  const origin = headerStore.get("origin");
  if (origin) return origin;
  const host = headerStore.get("host");
  if (host) return `${host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https"}://${host}`;
  return env.NEXT_PUBLIC_APP_URL;
}

export async function signIn(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = loginSchema.safeParse({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if (!parsed.success) return { fieldErrors: fieldErrorsFrom(parsed.error) };
  if (!isSupabaseConfigured) return { error: NOT_CONNECTED };

  const supabase = await createClient();
  if (!supabase) return { error: NOT_CONNECTED };

  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) {
    // Generic message: never reveal whether the email exists.
    return { error: "Could not sign in. Check your email and password, then try again." };
  }

  // Route onboarding-incomplete students to onboarding, everyone else onward.
  const { data: student } = await supabase
    .from("student_profiles")
    .select("onboarding_completed_at")
    .eq("user_id", data.user.id)
    .maybeSingle();

  const next = safeNext(formData.get("next"), "/dashboard");
  revalidatePath("/", "layout");
  redirect(student?.onboarding_completed_at ? next : "/onboarding");
}

export async function signUp(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = registerSchema.safeParse({
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if (!parsed.success) return { fieldErrors: fieldErrorsFrom(parsed.error) };
  if (!isSupabaseConfigured) return { error: NOT_CONNECTED };

  const supabase = await createClient();
  if (!supabase) return { error: NOT_CONNECTED };

  const origin = await appOrigin();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { display_name: parsed.data.name },
      emailRedirectTo: `${origin}/auth/callback?next=/onboarding`,
    },
  });
  if (error) {
    return {
      error:
        "Could not create your account. If you already registered, sign in or reset your password.",
    };
  }
  if (data.session) {
    revalidatePath("/", "layout");
    redirect("/onboarding");
  }
  // Email confirmation enabled: no session until the link is clicked.
  return {
    message:
      "Check your email to confirm your account, then sign in. The confirmation link brings you back to onboarding.",
  };
}

export async function signOut() {
  const supabase = await createClient();
  if (supabase) await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}

export async function requestPasswordReset(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = forgotPasswordSchema.safeParse({
    email: String(formData.get("email") ?? ""),
  });
  if (!parsed.success) return { fieldErrors: fieldErrorsFrom(parsed.error) };
  if (!isSupabaseConfigured) return { error: NOT_CONNECTED };

  const supabase = await createClient();
  if (!supabase) return { error: NOT_CONNECTED };

  const origin = await appOrigin();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${origin}/auth/callback?next=/reset-password`,
  });
  // Same response whether or not the email is registered.
  return {
    message:
      "If an account exists for that email, a password reset link is on its way. Check your inbox.",
  };
}

export async function updatePassword(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = resetPasswordSchema.safeParse({
    password: String(formData.get("password") ?? ""),
    confirmPassword: String(formData.get("confirmPassword") ?? ""),
  });
  if (!parsed.success) return { fieldErrors: fieldErrorsFrom(parsed.error) };
  if (!isSupabaseConfigured) return { error: NOT_CONNECTED };

  const supabase = await createClient();
  if (!supabase) return { error: NOT_CONNECTED };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return {
      error: "Your reset link has expired or was already used. Request a new one.",
    };
  }
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: "Could not update your password. Request a new reset link." };
  revalidatePath("/", "layout");
  redirect("/dashboard");
}
