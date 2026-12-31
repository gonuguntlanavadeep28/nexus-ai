import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ProfileForm } from "@/components/profile/profile-form";
import { initialFromRows } from "@/lib/profile-initial";
import { getCurrentStudent } from "@/lib/auth/student";

export const metadata: Metadata = { title: "Your profile" };

export default async function ProfilePage() {
  const { configured, user, profile, student, onboardingComplete } =
    await getCurrentStudent();
  if (configured && !user) redirect("/login?next=/profile");
  return (
    <>
      {configured && !onboardingComplete ? (
        <p className="mx-auto mb-8 max-w-3xl rounded-card border border-hairline bg-card px-5 py-4 text-sm text-body">
          Finish{" "}
          <Link href="/onboarding" className="font-semibold text-ink underline decoration-lime decoration-2 underline-offset-4">
            onboarding
          </Link>{" "}
          to unlock your personalised dashboard. Saving here completes it too.
        </p>
      ) : null}
      <ProfileForm
        mode="profile"
        configured={configured}
        initial={initialFromRows(profile, student)}
      />
    </>
  );
}
