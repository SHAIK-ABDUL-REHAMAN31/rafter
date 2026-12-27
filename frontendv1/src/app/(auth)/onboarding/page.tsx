import type { Metadata } from "next";
import { AuthShell } from "@/components/layouts/auth-shell";
import { OnboardingScreens } from "@/features/onboarding/components/onboarding-screens";

export const metadata: Metadata = {
  title: "Welcome to RAFTER — Build Your Next.",
  description:
    "Explore the RAFTER onboarding experience before heading into your workspace.",
};

export default function OnboardingPage() {
  return (
    <AuthShell backHref="/home" backLabel="Skip for now" showOnboardingLink={false}>
      <OnboardingScreens initialStep={0} />
    </AuthShell>
  );
}
