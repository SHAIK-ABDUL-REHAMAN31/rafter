"use client";

import Link from "next/link";
import { ArrowRightIcon, CheckCircleIcon } from "@/components/ui/auth-icons";
import { BrandLogo } from "@/components/ui/brand-logo";
import { CrownIcon } from "@/components/ui/platform-icons";
import { useRafterDemo } from "@/providers/rafter-demo-provider";

const PREMIUM_PERKS = [
  "Ad-free experience across the entire ecosystem",
  "Exclusive job opportunities & early event access",
  "Priority communities & verified builder badge",
  "Direct mentor feedback & project spotlights",
];

export default function PremiumPage() {
  const { user, updateUser } = useRafterDemo();

  return (
    <div className="mx-auto flex w-full max-w-[680px] flex-col gap-6">
      {user.isPremium ? (
        <section className="border border-[#E5E9E6] bg-white p-8 text-center sm:p-10">
          <div className="flex flex-col items-center">
            <div className="flex h-14 w-14 items-center justify-center border border-[#DCEFB4] bg-[#F0FBD9] text-[#279A54]">
              <CheckCircleIcon className="h-7 w-7" />
            </div>
            <h1 className="mt-5 text-[26px] font-semibold tracking-[-0.02em] text-[#171A18]">
              Plan active
            </h1>
            <p className="mt-2 max-w-sm text-[14px] font-normal leading-relaxed text-[#58605A]">
              Rafter Premium is active for {user.name}.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              <Link
                href="/explore"
                className="inline-flex h-10 items-center gap-2 rounded-none bg-[#B7F34A] px-6 text-[13px] font-normal text-[#171A18] hover:bg-[#A5E83A]"
              >
                <span>Explore</span>
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => updateUser({ isPremium: false })}
                className="h-10 rounded-none border border-[#DCE2DE] bg-white px-5 text-[13px] font-normal text-[#58605A] hover:bg-[#EEF1EF] hover:text-[#171A18]"
              >
                Reset preview
              </button>
            </div>
            <div className="mt-8">
              <BrandLogo variant="mark" className="h-6 w-auto" />
            </div>
          </div>
        </section>
      ) : (
        <section className="border border-[#141715] bg-[#141715] p-8 text-white sm:p-10">
          <div className="flex flex-col items-start">
            <div className="flex h-12 w-12 items-center justify-center border border-[#262B28] bg-[#202522] text-[#B7F34A]">
              <CrownIcon className="h-6 w-6" />
            </div>
            <h1 className="mt-5 text-[26px] font-semibold tracking-[-0.02em] text-white">
              Rafter Pro
            </h1>
            <p className="mt-1.5 max-w-md text-[14px] font-normal text-[#C5CEC8]">
              Priority opportunities, ad-free feed, and extended builder tools.
            </p>

            <ul className="mt-6 w-full divide-y divide-[#262B28] border border-[#262B28]">
              {PREMIUM_PERKS.map((perk) => (
                <li
                  key={perk}
                  className="flex items-center gap-3 bg-[#1E2320] px-4 py-3 text-[14px] font-normal text-white"
                >
                  <CheckCircleIcon className="h-4 w-4 shrink-0 text-[#B7F34A]" />
                  <span>{perk}</span>
                </li>
              ))}
            </ul>

            <div className="mt-6 w-full">
              <button
                type="button"
                onClick={() => updateUser({ isPremium: true })}
                className="h-11 w-full rounded-none bg-[#B7F34A] px-6 text-[14px] font-normal text-[#171A18] transition-[background-color] duration-150 hover:bg-[#A5E83A] tabular-nums"
              >
                Upgrade to Rafter Pro · $9/mo
              </button>
              <p className="mt-3 text-[12px] font-normal text-[#C5CEC8]">
                Preview only — no payment required.
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
