import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";
import { InterviewPrep } from "@/components/phase09/interview-prep";
import { getCurrentStudent } from "@/lib/auth/student";

export const metadata: Metadata = { title: "Interview Preparation" };
export const dynamic = "force-dynamic";

/**
 * Phase 09 AI Interview Preparation: topic sessions with rubric
 * evaluation, history and per-topic progress. Signed-out -> login,
 * onboarding incomplete -> onboarding, Supabase not configured ->
 * honest not-connected state (same pattern as /ai).
 */
export default async function InterviewsPage() {
  const { configured, user, onboardingComplete } = await getCurrentStudent();

  const heading = (
    <>
      <p className="eyebrow">
        <span className="text-lime" aria-hidden>
          ●
        </span>{" "}
        Interview preparation
      </p>
      <h1 className="mt-5 text-[clamp(38px,5.4vw,68px)] leading-[0.96] font-extrabold tracking-[-0.03em] uppercase">
        Practise. Get <span className="serif-accent text-[1.05em]">scored</span>
        <span
          aria-hidden
          className="ml-[0.04em] inline-block size-[0.13em] rounded-full bg-lime align-baseline"
        />
      </h1>
      <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-grey">
        Topic-wise mock sessions — Python to HR — with rubric feedback on
        correctness, depth, examples and communication. Scores are
        AI-assessed estimates to guide practice, not official marks, and no
        code is executed: coding answers are assessed as text.
      </p>
    </>
  );

  if (!configured) {
    return (
      <div className="mx-auto max-w-5xl">
        {heading}
        <EmptyState
          className="mt-10"
          title="Accounts not connected yet"
          description="Interview sessions, scores and progress are saved to your account. Connect Supabase (docs/SUPABASE_SETUP.md), then register and complete onboarding. Until a live AI provider is configured, questions come from the curated bank and scoring is a clearly labelled demo rubric."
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

  if (!user) redirect(`/login?next=${encodeURIComponent("/interviews")}`);
  if (!onboardingComplete) redirect("/onboarding");

  return (
    <div className="mx-auto max-w-5xl">
      {heading}
      <InterviewPrep />
    </div>
  );
}
