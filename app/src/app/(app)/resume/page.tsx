import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";
import { ResumeAnalyser } from "@/components/phase09/resume-analyser";
import { getCurrentStudent } from "@/lib/auth/student";

export const metadata: Metadata = { title: "Resume Analyser" };
export const dynamic = "force-dynamic";

/**
 * Phase 09 Resume Analyser: PDF upload / pasted text, deterministic
 * checks + AI feedback, private history. Signed-out -> login,
 * onboarding incomplete -> onboarding, Supabase not configured ->
 * honest not-connected state (same pattern as /ai).
 */
export default async function ResumePage() {
  const { configured, user, onboardingComplete } = await getCurrentStudent();

  if (!configured) {
    return (
      <div className="mx-auto max-w-5xl">
        <p className="eyebrow">
          <span className="text-lime" aria-hidden>
            ●
          </span>{" "}
          Career tools
        </p>
        <h1 className="mt-5 text-[clamp(38px,5.4vw,68px)] leading-[0.96] font-extrabold tracking-[-0.03em] uppercase">
          Resume <span className="serif-accent text-[1.05em]">analyser</span>
          <span
            aria-hidden
            className="ml-[0.04em] inline-block size-[0.13em] rounded-full bg-lime align-baseline"
          />
        </h1>
        <EmptyState
          className="mt-10"
          title="Accounts not connected yet"
          description="The Resume Analyser keeps your resume and reports private in your account, so it needs Supabase connected (docs/SUPABASE_SETUP.md). Register and complete onboarding once accounts are live."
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

  if (!user) redirect(`/login?next=${encodeURIComponent("/resume")}`);
  if (!onboardingComplete) redirect("/onboarding");

  return <ResumeAnalyser />;
}
