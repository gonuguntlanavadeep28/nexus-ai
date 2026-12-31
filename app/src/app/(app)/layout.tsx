import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { getCurrentStudent } from "@/lib/auth/student";

/**
 * Authenticated student shell. When Supabase is configured, unauthenticated
 * requests are redirected to login here as well as in the proxy (defence in
 * depth). When not configured, the shell renders its honest preview state
 * with no private data.
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { configured, user, profile } = await getCurrentStudent();
  if (configured && !user) redirect("/login");
  return (
    <AppShell
      configured={configured}
      userName={profile?.display_name ?? null}
      userEmail={user?.email ?? null}
    >
      {children}
    </AppShell>
  );
}
