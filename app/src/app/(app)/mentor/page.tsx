import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";
import { MentorChat } from "@/components/ai/mentor-chat";
import { getCurrentStudent } from "@/lib/auth/student";

export const metadata: Metadata = { title: "AI Mentor" };
export const dynamic = "force-dynamic";

/**
 * Phase 07 mentor chat. Signed-out -> login, onboarding incomplete ->
 * onboarding, Supabase not configured -> honest not-connected state.
 * Demo vs live AI is decided server-side and labelled in the UI.
 */
export default async function MentorPage() {
  const { configured, user, profile, onboardingComplete } = await getCurrentStudent();

  if (!configured) {
    return (
      <div className="mx-auto max-w-5xl">
        <p className="eyebrow">
          <span className="text-lime" aria-hidden>
            ●
          </span>{" "}
          AI mentor
        </p>
        <h1 className="mt-5 text-[clamp(38px,5.4vw,68px)] leading-[0.96] font-extrabold tracking-[-0.03em] uppercase">
          Ask your <span className="serif-accent text-[1.05em]">mentor</span>
          <span
            aria-hidden
            className="ml-[0.04em] inline-block size-[0.13em] rounded-full bg-lime align-baseline"
          />
        </h1>
        <EmptyState
          className="mt-10"
          title="Accounts not connected yet"
          description="The mentor needs your account and profile to personalise answers and save conversations. Connect Supabase (docs/SUPABASE_SETUP.md), then register and complete onboarding. Until a live AI provider is configured, answers are clearly labelled demo samples."
          action={
            <Button asChild variant="ghost" size="plain" arrow={false}>
              <Link href="/#mentor">
                <Compass className="size-4" aria-hidden /> See the mentor preview
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  if (!user) redirect("/login?next=/mentor");
  if (!onboardingComplete) redirect("/onboarding");

  return <MentorChat userName={profile?.display_name ?? null} />;
}
