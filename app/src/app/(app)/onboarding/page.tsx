import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ProfileForm } from "@/components/profile/profile-form";
import { initialFromRows } from "@/lib/profile-initial";
import { getCurrentStudent } from "@/lib/auth/student";

export const metadata: Metadata = { title: "Onboarding" };

export default async function OnboardingPage() {
  const { configured, user, profile, student, onboardingComplete } =
    await getCurrentStudent();
  // Proxy already guards this route when configured; double-check here so
  // protection never depends on a single layer.
  if (configured && !user) redirect("/login?next=/onboarding");
  if (configured && onboardingComplete) redirect("/dashboard");
  return (
    <ProfileForm
      mode="onboarding"
      configured={configured}
      initial={initialFromRows(profile, student)}
    />
  );
}
