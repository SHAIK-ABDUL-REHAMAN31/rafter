"use client";

import Link from "next/link";
import { ArrowRightIcon, CheckCircleIcon } from "@/components/ui/auth-icons";
import { BrandLogo } from "@/components/ui/brand-logo";
import { CrownIcon } from "@/components/ui/platform-icons";
import { useRafterDemo } from "@/providers/rafter-demo-provider";

const PREMIUM_PERKS = [
  "Ad-free experience across the entire ecosystem",
  "Exclusive job opportunities & early event access",
  "Premium communities & verified builder badge",
  "Priority mentor feedback & project spotlights",
];

export default function PremiumPage() {
  const { user, updateUser } = useRafterDemo();

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      {user.isPremium ? (
        /* Completion / You're all set! screen matching Screen 24 */
        <section className="relative overflow-hidden rounded-[34px] border border-[#E5E9E6] bg-white p-8 text-center shadow-[0_20px_56px_rgba(20,28,22,0.08)] sm:p-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 left-1/2 h-48 w-72 -translate-x-1/2 rounded-full bg-[#B7F34A]/35 blur-3xl"
          />
          <div className="relative z-10 flex flex-col items-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#279A54] text-white shadow-md">
              <CheckCircleIcon className="h-8 w-8" />
            </div>
            <h1 className="mt-6 text-3xl font-semibold tracking-tight text-[#171A18]">
              You&apos;re all set!
            </h1>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#747C76]">
              Welcome to Rafter Premium, {user.name}. Let&apos;s build your next together.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                href="/explore"
                className="inline-flex items-center gap-2 rounded-full bg-[#B7F34A] px-8 py-3.5 text-sm font-semibold text-[#171A18] hover:bg-[#A5E83A]"
              >
                <span>Explore Now</span>
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => updateUser({ isPremium: false })}
                className="rounded-full border border-[#E5E9E6] bg-white px-5 py-3.5 text-xs font-semibold text-[#747C76] hover:text-[#171A18]"
              >
                Reset Preview
              </button>
            </div>
            <div className="mt-8">
              <BrandLogo variant="mark" className="h-5 w-auto" />
            </div>
          </div>
        </section>
      ) : (
        /* Go Premium dark gold/lime card matching Screen 23 */
        <section className="relative overflow-hidden rounded-[34px] bg-[#141715] p-8 text-white shadow-[0_24px_64px_rgba(16,20,18,0.3)] sm:p-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 right-8 h-56 w-56 rounded-full bg-[#E9B93F]/20 blur-3xl"
          />
          <div className="relative z-10 flex flex-col items-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-3xl border border-[#E9B93F]/30 bg-[#E9B93F]/15 text-[#E9B93F]">
              <CrownIcon className="h-8 w-8" />
            </div>
            <h1 className="mt-5 text-3xl font-semibold tracking-tight">Go Premium</h1>
            <p className="mt-2 max-w-md text-sm text-white/70">
              Unlock more features and accelerate your growth across RAFTER.
            </p>

            <ul className="mt-7 flex w-full max-w-md flex-col gap-3 text-left">
              {PREMIUM_PERKS.map((perk) => (
                <li
                  key={perk}
                  className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white/90"
                >
                  <CheckCircleIcon className="h-4 w-4 shrink-0 text-[#E9B93F]" />
                  <span>{perk}</span>
                </li>
              ))}
            </ul>

            <div className="mt-7 w-full max-w-md">
              <button
                type="button"
                onClick={() => updateUser({ isPremium: true })}
                className="w-full rounded-full bg-gradient-to-r from-[#E9B93F] to-[#F3CD5C] px-6 py-4 text-base font-semibold text-[#171A18] shadow-lg transition-transform hover:scale-[1.01]"
              >
                Upgrade to Premium · $9/mo
              </button>
              <p className="mt-3 text-xs text-white/50">
                Sample preview — no payment or backend required. Cancel anytime.
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
