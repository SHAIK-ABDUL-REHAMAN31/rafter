"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { ArrowRightIcon } from "@/components/ui/auth-icons";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { ONBOARDED_COOKIE } from "@/lib/supabase/config";

type OnboardingStep = 0 | 1 | 2;

interface EcosystemPillar {
  id: string;
  label: string;
  tilt: string;
  accent: string;
  description: string;
}

const ECOSYSTEM_PILLARS: EcosystemPillar[] = [
  {
    id: "jobs",
    label: "Jobs",
    tilt: "-rotate-3",
    accent: "bg-[#EEF3FA] text-[#171A18] border-[#DFE7F2]",
    description: "Discover internships, remote roles, and career-defining opportunities.",
  },
  {
    id: "learn",
    label: "Learn",
    tilt: "rotate-2",
    accent: "bg-[#EFEFFA] text-[#171A18] border-[#E1E0F5]",
    description: "Build real-world skills through structured courses, tracks, and mentors.",
  },
  {
    id: "connect",
    label: "Connect",
    tilt: "-rotate-2",
    accent: "bg-[#F3F5F7] text-[#171A18] border-[#E5E9E6]",
    description: "Meet ambitious peers, founders, builders, and hiring teams.",
  },
  {
    id: "projects",
    label: "Projects",
    tilt: "rotate-3",
    accent: "bg-[#EEF3FA] text-[#171A18] border-[#DFE7F2]",
    description: "Ship collaborative builds, open-source initiatives, and portfolio work.",
  },
  {
    id: "communities",
    label: "Communities",
    tilt: "-rotate-1",
    accent: "bg-[#F0FBD9] text-[#171A18] border-[#DCEFB4]",
    description: "Join focused spaces for tech, design, startups, and career growth.",
  },
  {
    id: "events",
    label: "Events",
    tilt: "rotate-2",
    accent: "bg-[#EEF3FA] text-[#171A18] border-[#DFE7F2]",
    description: "Attend hackathons, workshops, AMAs, and live community meetups.",
  },
  {
    id: "marketplace",
    label: "Marketplace",
    tilt: "-rotate-2",
    accent: "bg-[#F3F5F7] text-[#171A18] border-[#E5E9E6]",
    description: "Offer freelance services, templates, and digital products.",
  },
];

const STEP_LABELS = ["Brand Splash", "Welcome", "Ecosystem"];

export function OnboardingScreens({ initialStep = 0 }: { initialStep?: OnboardingStep }) {
  const router = useRouter();
  const [step, setStep] = useState<OnboardingStep>(initialStep);
  const [activePillar, setActivePillar] = useState<EcosystemPillar>(ECOSYSTEM_PILLARS[4]);
  const [completing, setCompleting] = useState(false);

  async function finishOnboarding() {
    if (completing) return;
    setCompleting(true);

    document.cookie = `${ONBOARDED_COOKIE}=1; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;

    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.updateUser({
        data: { onboarded: true },
      });
    }

    router.push("/home");
    router.refresh();
  }

  return (
    <div className="flex w-full max-w-5xl flex-col items-center gap-6">
      {/* Screen switcher pills */}
      <div
        role="tablist"
        aria-label="Onboarding screens"
        className="inline-flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-[#E5E9E6] bg-white p-1.5 shadow-xs"
      >
        {STEP_LABELS.map((label, index) => {
          const isActive = step === index;
          return (
            <button
              key={label}
              role="tab"
              type="button"
              aria-selected={isActive}
              onClick={() => setStep(index as OnboardingStep)}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition-all sm:text-sm ${
                isActive
                  ? "bg-[#171A18] text-white shadow-xs"
                  : "text-[#747C76] hover:bg-[#EEF1EF] hover:text-[#171A18]"
              }`}
            >
              {index + 1}. {label}
            </button>
          );
        })}
      </div>

      {/* Main screen viewport card */}
      <div className="w-full max-w-[440px]">
        {step === 0 && (
          <section
            aria-label="RAFTER Splash Screen"
            className="relative flex min-h-[650px] flex-col justify-between overflow-hidden rounded-[34px] bg-[#141715] px-7 pb-9 pt-10 text-white shadow-[0_24px_64px_rgba(16,20,18,0.28)]"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-16 h-64 w-64 -translate-x-1/2 rounded-full bg-[#B7F34A]/12 blur-3xl"
            />

            <div className="relative z-10 flex items-center justify-between text-xs font-medium text-white/60">
              <span>RAFTER OS</span>
              <button
                type="button"
                onClick={() => void finishOnboarding()}
                disabled={completing}
                className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/85 transition-colors hover:bg-white/20"
              >
                {completing ? "Opening..." : "Skip for now"}
              </button>
            </div>

            {/* Centered brand mark + wordmark + tagline */}
            <div className="relative z-10 my-auto flex flex-col items-center text-center">
              <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-3xl border border-white/10 bg-[#1E2320] p-4 shadow-lg">
                <BrandLogo
                  variant="mark"
                  tone="dark"
                  className="h-5 w-auto"
                  priority
                  alt="RAFTER double chevron mark"
                />
              </div>

              <BrandLogo
                variant="wordmark"
                tone="dark"
                className="h-9 w-auto"
                priority
                alt="RAFTER"
              />

              <p className="mt-4 text-xl font-medium tracking-tight text-white/90">
                Build Your Next.
              </p>
              <p className="mt-2 max-w-[260px] text-sm leading-relaxed text-white/55">
                People, skills, opportunities, and ideas in one connected ecosystem.
              </p>

              <button
                type="button"
                onClick={() => setStep(1)}
                className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#B7F34A] px-7 py-3.5 text-sm font-semibold text-[#171A18] transition-all hover:bg-[#A5E83A] active:scale-[0.98]"
              >
                <span>Enter Rafter</span>
                <ArrowRightIcon className="h-4 w-4" />
              </button>
            </div>

            <div
              aria-hidden="true"
              className="pointer-events-none relative z-0 -mx-7 -mb-9 mt-6 h-36 overflow-hidden"
            >
              <div className="absolute -bottom-10 left-[-12%] h-32 w-64 -rotate-12 rounded-3xl bg-[#202522] shadow-2xl" />
              <div className="absolute -bottom-12 left-[22%] h-36 w-72 -rotate-12 rounded-3xl bg-gradient-to-tr from-[#262B28] via-[#2B322D] to-[#343D37] shadow-2xl" />
              <div className="absolute -bottom-14 right-[-10%] h-36 w-64 -rotate-12 rounded-3xl bg-gradient-to-tr from-[#7CD21A] via-[#AAFF00] to-[#C8FF5C] opacity-95 shadow-2xl" />
            </div>
          </section>
        )}

        {step === 1 && (
          <section
            aria-label="Welcome to RAFTER"
            className="relative flex min-h-[650px] flex-col justify-between overflow-hidden rounded-[34px] border border-[#E5E9E6] bg-white px-7 pb-8 pt-7 text-[#171A18] shadow-[0_20px_56px_rgba(20,28,22,0.09)]"
          >
            {/* Top progress dots */}
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep(0)}
                className="text-xs font-medium text-[#747C76] hover:text-[#171A18]"
              >
                Back
              </button>
              <div className="flex items-center gap-1.5" aria-label="Step 2 of 3">
                <span className="h-2 w-2 rounded-full bg-[#DCE2DE]" />
                <span className="h-2 w-5 rounded-full bg-[#171A18]" />
                <span className="h-2 w-2 rounded-full bg-[#DCE2DE]" />
              </div>
              <button
                type="button"
                onClick={() => void finishOnboarding()}
                disabled={completing}
                className="text-xs font-medium text-[#747C76] hover:text-[#171A18]"
              >
                {completing ? "Opening..." : "Skip for now"}
              </button>
            </div>

            {/* Warm 3D illustration */}
            <div className="relative mx-auto mt-3 flex w-full max-w-[340px] flex-col items-center">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-6 top-4 h-56 rounded-full bg-[#F0FBD9] blur-2xl"
              />
              <div className="relative overflow-hidden rounded-3xl bg-white">
                <Image
                  src="/illustrations/ecosystem-welcome.jpg"
                  alt="Diverse students and young professionals collaborating with laptops"
                  width={960}
                  height={720}
                  priority
                  className="h-auto w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-white to-transparent"
                />
              </div>
            </div>

            {/* Copy & CTAs */}
            <div className="relative z-10 mt-2 text-center">
              <h1 className="text-[24px] font-semibold leading-[1.2] tracking-tight text-[#171A18] sm:text-[26px]">
                A connected ecosystem for people, skills, opportunities and ideas.
              </h1>
              <p className="mx-auto mt-3 max-w-[290px] text-sm leading-relaxed text-[#747C76]">
                From learning to earning, Rafter brings it all together.
              </p>

              <div className="mt-7 flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#B7F34A] px-6 py-3.5 text-base font-semibold text-[#171A18] shadow-xs transition-all hover:bg-[#A5E83A] active:scale-[0.99]"
                >
                  <span>Continue</span>
                  <ArrowRightIcon className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void finishOnboarding()}
                  disabled={completing}
                  className="inline-flex w-full items-center justify-center rounded-full px-6 py-2.5 text-sm font-semibold text-[#747C76] transition-colors hover:bg-[#EEF1EF] hover:text-[#171A18]"
                >
                  Skip for now
                </button>
              </div>
            </div>
          </section>
        )}

        {step === 2 && (
          <section
            aria-label="Build Your Next"
            className="relative flex min-h-[650px] flex-col justify-between overflow-hidden rounded-[34px] border border-[#E5E9E6] bg-white px-7 pb-8 pt-7 text-[#171A18] shadow-[0_20px_56px_rgba(20,28,22,0.09)]"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-16 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-[#B7F34A]/28 blur-3xl"
            />

            {/* Top bar */}
            <div className="relative z-10 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-xs font-medium text-[#747C76] hover:text-[#171A18]"
              >
                Back
              </button>
              <div className="flex items-center gap-1.5" aria-label="Step 3 of 3">
                <span className="h-2 w-2 rounded-full bg-[#DCE2DE]" />
                <span className="h-2 w-2 rounded-full bg-[#DCE2DE]" />
                <span className="h-2 w-5 rounded-full bg-[#171A18]" />
              </div>
              <button
                type="button"
                onClick={() => void finishOnboarding()}
                disabled={completing}
                className="text-xs font-medium text-[#747C76] hover:text-[#171A18]"
              >
                Skip for now
              </button>
            </div>

            {/* Heading */}
            <div className="relative z-10 mt-4 text-center">
              <h1 className="text-3xl font-semibold tracking-tight text-[#171A18] sm:text-[34px]">
                Build Your Next.
              </h1>
              <p className="mt-1.5 text-sm font-medium text-[#747C76]">Learn. Connect. Grow.</p>
            </div>

            {/* Floating ecosystem chips */}
            <div className="relative z-10 my-4 flex flex-wrap items-center justify-center gap-3 px-1">
              {ECOSYSTEM_PILLARS.map((pillar) => {
                const selected = activePillar.id === pillar.id;
                return (
                  <button
                    key={pillar.id}
                    type="button"
                    onClick={() => setActivePillar(pillar)}
                    className={`rounded-2xl border px-4 py-2.5 text-sm font-semibold shadow-xs transition-all hover:-translate-y-0.5 ${
                      pillar.tilt
                    } ${
                      selected
                        ? "border-[#171A18] bg-[#B7F34A] text-[#171A18] shadow-md scale-[1.04]"
                        : `${pillar.accent} hover:border-[#C5CEC8]`
                    }`}
                  >
                    {pillar.label}
                  </button>
                );
              })}
            </div>

            {/* Live pillar callout + Brand mark */}
            <div className="relative z-10 flex flex-col items-center gap-4 text-center">
              <div className="w-full rounded-2xl border border-[#E5E9E6] bg-[#F7F8F7]/90 px-4 py-3 text-xs leading-relaxed text-[#4E5650]">
                <span className="font-semibold text-[#171A18]">{activePillar.label}: </span>
                {activePillar.description}
              </div>

              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#B7F34A] p-2.5 shadow-sm">
                  <BrandLogo
                    variant="mark"
                    className="h-3.5 w-auto"
                    alt="RAFTER symbol"
                  />
                </div>
                <BrandLogo
                  variant="wordmark"
                  className="h-9 w-auto"
                  alt="RAFTER wordmark"
                />
              </div>
            </div>

            {/* Finish Actions */}
            <div className="relative z-10 mt-4 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => void finishOnboarding()}
                disabled={completing}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#171A18] px-6 py-3.5 text-base font-semibold text-white transition-all hover:bg-[#252A27] active:scale-[0.99] disabled:opacity-60"
              >
                <span>{completing ? "Opening Home..." : "Go to Home"}</span>
                <ArrowRightIcon className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => void finishOnboarding()}
                disabled={completing}
                className="inline-flex w-full items-center justify-center rounded-full border border-[#E5E9E6] bg-white px-6 py-3 text-sm font-semibold text-[#747C76] transition-colors hover:bg-[#EEF1EF] hover:text-[#171A18]"
              >
                Skip for now
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
