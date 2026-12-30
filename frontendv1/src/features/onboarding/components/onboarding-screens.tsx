"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { ArrowRightIcon } from "@/components/ui/auth-icons";
import { rafterApi } from "@/lib/api";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { ONBOARDED_COOKIE } from "@/lib/supabase/config";

type OnboardingStep = 0 | 1 | 2;

interface EcosystemPillar {
  id: string;
  label: string;
  accent: string;
  description: string;
}

const ECOSYSTEM_PILLARS: EcosystemPillar[] = [
  {
    id: "jobs",
    label: "Jobs",
    accent: "bg-[#EEF3FA] text-[#171A18] border-[#DFE7F2]",
    description: "Discover internships, remote roles, and career-defining opportunities.",
  },
  {
    id: "learn",
    label: "Learn",
    accent: "bg-[#EFEFFA] text-[#171A18] border-[#E1E0F5]",
    description: "Build real-world skills through structured courses, tracks, and mentors.",
  },
  {
    id: "connect",
    label: "Connect",
    accent: "bg-[#F7F8F7] text-[#171A18] border-[#DCE2DE]",
    description: "Meet ambitious peers, founders, builders, and hiring teams.",
  },
  {
    id: "projects",
    label: "Projects",
    accent: "bg-[#EEF3FA] text-[#171A18] border-[#DFE7F2]",
    description: "Ship collaborative builds, open-source initiatives, and portfolio work.",
  },
  {
    id: "communities",
    label: "Communities",
    accent: "bg-[#F0FBD9] text-[#171A18] border-[#DCEFB4]",
    description: "Join focused spaces for tech, design, startups, and career growth.",
  },
  {
    id: "events",
    label: "Events",
    accent: "bg-[#EEF3FA] text-[#171A18] border-[#DFE7F2]",
    description: "Attend hackathons, workshops, AMAs, and live community meetups.",
  },
  {
    id: "marketplace",
    label: "Marketplace",
    accent: "bg-[#F7F8F7] text-[#171A18] border-[#DCE2DE]",
    description: "Offer freelance services, templates, and digital products.",
  },
];

const STEP_LABELS = ["Brand", "Welcome", "Ecosystem"];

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
    await Promise.allSettled([
      supabase ? supabase.auth.updateUser({ data: { onboarded: true } }) : Promise.resolve(),
      rafterApi.profiles.updateMe({ onboarded: true }),
    ]);

    router.push("/home");
    router.refresh();
  }

  return (
    <div className="flex w-full max-w-5xl flex-col items-center gap-6">
      {/* Screen switcher */}
      <div
        role="tablist"
        aria-label="Onboarding screens"
        className="inline-flex flex-wrap items-center justify-center border border-[#DCE2DE] bg-white p-1"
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
              className={`rounded-none px-4 py-1.5 text-[13px] font-normal transition-[background-color,color] duration-150 ${
                isActive
                  ? "bg-[#171A18] text-white"
                  : "text-[#58605A] hover:bg-[#EEF1EF] hover:text-[#171A18]"
              }`}
            >
              {index + 1}. {label}
            </button>
          );
        })}
      </div>

      {/* Main viewport frame */}
      <div className="w-full max-w-[460px]">
        {step === 0 && (
          <section
            aria-label="RAFTER Splash Screen"
            className="flex min-h-[600px] flex-col justify-between rounded-none border border-[#141715] bg-[#141715] px-7 pb-8 pt-7 text-white"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3 text-[12px] font-normal text-[#C5CEC8]">
              <span>RAFTER</span>
              <button
                type="button"
                onClick={() => void finishOnboarding()}
                disabled={completing}
                className="rounded-none border border-white/20 px-3 py-1 text-[12px] text-white transition-[background-color] duration-150 hover:bg-white/10"
              >
                {completing ? "Opening…" : "Skip for now"}
              </button>
            </div>

            <div className="my-auto flex flex-col items-center text-center">
              <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-none border border-white/15 bg-[#1E2320] p-3">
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

              <p className="mt-4 text-[20px] font-semibold tracking-tight text-white">
                Build Your Next.
              </p>
              <p className="mt-2 max-w-[270px] text-[14px] leading-relaxed text-[#C5CEC8]">
                People, skills, opportunities, and ideas in one connected workspace.
              </p>

              <button
                type="button"
                onClick={() => setStep(1)}
                className="mt-8 inline-flex items-center gap-2 rounded-none bg-[#B7F34A] px-7 py-3 text-[14px] font-normal text-[#141715] transition-[background-color] duration-150 hover:bg-[#A5E83A]"
              >
                <span>Enter Rafter</span>
                <ArrowRightIcon className="h-4 w-4" />
              </button>
            </div>

            <div className="h-2 w-full bg-[#B7F34A]" aria-hidden="true" />
          </section>
        )}

        {step === 1 && (
          <section
            aria-label="Welcome to RAFTER"
            className="flex min-h-[600px] flex-col justify-between rounded-none border border-[#DCE2DE] bg-white px-7 pb-8 pt-7 text-[#171A18]"
          >
            <div className="flex items-center justify-between border-b border-[#E5E9E6] pb-3">
              <button
                type="button"
                onClick={() => setStep(0)}
                className="text-[12px] font-normal text-[#58605A] hover:text-[#171A18]"
              >
                Back
              </button>
              <div className="flex items-center gap-1.5" aria-label="Step 2 of 3">
                <span className="h-1.5 w-3 bg-[#DCE2DE]" />
                <span className="h-1.5 w-6 bg-[#171A18]" />
                <span className="h-1.5 w-3 bg-[#DCE2DE]" />
              </div>
              <button
                type="button"
                onClick={() => void finishOnboarding()}
                disabled={completing}
                className="text-[12px] font-normal text-[#58605A] hover:text-[#171A18]"
              >
                {completing ? "Opening…" : "Skip for now"}
              </button>
            </div>

            <div className="my-5 overflow-hidden rounded-none border border-[#E5E9E6] bg-white">
              <Image
                src="/illustrations/ecosystem-welcome.jpg"
                alt="Diverse students and young professionals collaborating with laptops"
                width={960}
                height={720}
                priority
                className="h-auto w-full rounded-none object-cover"
              />
            </div>

            <div className="text-center">
              <h1 className="text-[22px] font-semibold leading-[1.25] tracking-tight text-[#171A18]">
                A connected ecosystem for people, skills, opportunities and ideas.
              </h1>
              <p className="mx-auto mt-2.5 max-w-[300px] text-[14px] leading-relaxed text-[#58605A]">
                From learning to earning, Rafter brings it all together.
              </p>

              <div className="mt-6 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-none bg-[#B7F34A] px-6 py-3 text-[14px] font-normal text-[#141715] transition-[background-color] duration-150 hover:bg-[#A5E83A]"
                >
                  <span>Continue</span>
                  <ArrowRightIcon className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void finishOnboarding()}
                  disabled={completing}
                  className="inline-flex w-full items-center justify-center rounded-none border border-[#DCE2DE] bg-white px-6 py-2.5 text-[13px] font-normal text-[#58605A] hover:bg-[#EEF1EF] hover:text-[#171A18]"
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
            className="flex min-h-[600px] flex-col justify-between rounded-none border border-[#DCE2DE] bg-white px-7 pb-8 pt-7 text-[#171A18]"
          >
            <div className="flex items-center justify-between border-b border-[#E5E9E6] pb-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-[12px] font-normal text-[#58605A] hover:text-[#171A18]"
              >
                Back
              </button>
              <div className="flex items-center gap-1.5" aria-label="Step 3 of 3">
                <span className="h-1.5 w-3 bg-[#DCE2DE]" />
                <span className="h-1.5 w-3 bg-[#DCE2DE]" />
                <span className="h-1.5 w-6 bg-[#171A18]" />
              </div>
              <button
                type="button"
                onClick={() => void finishOnboarding()}
                disabled={completing}
                className="text-[12px] font-normal text-[#58605A] hover:text-[#171A18]"
              >
                Skip for now
              </button>
            </div>

            <div className="mt-4 text-center">
              <h1 className="text-[28px] font-semibold tracking-tight text-[#171A18]">
                Build Your Next.
              </h1>
              <p className="mt-1 text-[13px] font-normal text-[#58605A]">Learn. Connect. Grow.</p>
            </div>

            <div className="my-5 flex flex-wrap items-center justify-center gap-2">
              {ECOSYSTEM_PILLARS.map((pillar) => {
                const selected = activePillar.id === pillar.id;
                return (
                  <button
                    key={pillar.id}
                    type="button"
                    onClick={() => setActivePillar(pillar)}
                    className={`rounded-none border px-3.5 py-2 text-[13px] font-normal transition-[background-color,border-color] duration-150 ${
                      selected
                        ? "border-[#171A18] bg-[#B7F34A] text-[#141715]"
                        : `${pillar.accent} hover:border-[#171A18]`
                    }`}
                  >
                    {pillar.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col items-center gap-4 text-center">
              <div className="w-full rounded-none border border-[#E5E9E6] bg-[#F7F8F7] px-4 py-3 text-[13px] leading-relaxed text-[#58605A]">
                <span className="font-semibold text-[#171A18]">{activePillar.label}: </span>
                {activePillar.description}
              </div>

              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-none bg-[#B7F34A] p-2">
                  <BrandLogo
                    variant="mark"
                    className="h-3.5 w-auto"
                    alt="RAFTER symbol"
                  />
                </div>
                <BrandLogo
                  variant="wordmark"
                  className="h-8 w-auto"
                  alt="RAFTER wordmark"
                />
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => void finishOnboarding()}
                disabled={completing}
                className="inline-flex w-full items-center justify-center gap-2 rounded-none bg-[#171A18] px-6 py-3 text-[14px] font-normal text-white transition-[background-color] duration-150 hover:bg-[#252A27] disabled:opacity-60"
              >
                <span>{completing ? "Opening Home…" : "Go to Home"}</span>
                <ArrowRightIcon className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => void finishOnboarding()}
                disabled={completing}
                className="inline-flex w-full items-center justify-center rounded-none border border-[#DCE2DE] bg-white px-6 py-2.5 text-[13px] font-normal text-[#58605A] hover:bg-[#EEF1EF] hover:text-[#171A18]"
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
