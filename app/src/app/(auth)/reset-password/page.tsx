import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth/password-forms";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Choose a new password" };

export default async function ResetPasswordPage() {
  let hasSession = false;
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    const { data } = supabase
      ? await supabase.auth.getUser()
      : { data: { user: null } };
    hasSession = Boolean(data.user);
  }
  return <ResetPasswordForm configured={isSupabaseConfigured} hasSession={hasSession} />;
}
