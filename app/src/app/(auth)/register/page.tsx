import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata: Metadata = { title: "Start free" };

export default function RegisterPage() {
  return <AuthForm mode="register" configured={isSupabaseConfigured} />;
}
