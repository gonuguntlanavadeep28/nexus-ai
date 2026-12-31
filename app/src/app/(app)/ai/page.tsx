import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";
import { AiHub } from "@/components/ai/ai-hub";
import { AI_HUB_TABS, type AiHubTab } from "@/components/ai/ai-hub-tabs";
import { getCurrentStudent } from "@/lib/auth/student";

export const metadata: Metadata = { title: "AI Hub" };
export const dynamic = "force-dynamic";

/**
 * Phase 07 AI hub: projects, interview questions/evaluate, resume
 * feedback, skill-gap, roadmap. Tab via ?tab= (nav deep-links here).
 * Signed-out -> login, onboarding incomplete -> onboarding, Supabase not
 * configured -> honest not-connected state.
 */
export default async function AiPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { configured, user, onboardingComplete } = await getCurrentStudent();
  const { tab } = await searchParams;
  const initialTab: AiHubTab = (AI_HUB_TABS as readonly string[]).includes(tab ?? "")
    ? (tab as AiHubTab)
    : "projects";

  if (!configured) {
    return (
      <div className="mx-auto max-w-5xl">
        <p className="eyebrow">
          <span className="text-lime" aria-hidden>
            ●
          </span>{" "}
          AI tools
        </p>
        <h1 className="mt-5 text-[clamp(38px,5.4vw,68px)] leading-[0.96] font-extrabold tracking-[-0.03em] uppercase">
          Your AI <span className="serif-accent text-[1.05em]">hub</span>
          <span
            aria-hidden
            className="ml-[0.04em] inline-block size-[0.13em] rounded-full bg-lime align-baseline"
          />
        </h1>
        <EmptyState
          className="mt-10"
          title="Accounts not connected yet"
          description="Projects, interview practice, resume feedback, skill-gap and roadmap tools need your account and profile. Connect Supabase (docs/SUPABASE_SETUP.md), then register and complete onboarding. Until a live AI provider is configured, results are clearly labelled demo samples."
          action={
            <Button asChild variant="ghost" size="plain" arrow={false}>
              <Link href="/#features">
                <Compass className="size-4" aria-hidden /> Explore the platform
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  if (!user) redirect(`/login?next=${encodeURIComponent(`/ai?tab=${initialTab}`)}`);
  if (!onboardingComplete) redirect("/onboarding");

  return <AiHub initialTab={initialTab} />;
}
