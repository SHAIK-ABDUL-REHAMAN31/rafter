import Link from "next/link";
import type { ReactNode } from "react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { ArrowRightIcon } from "@/components/ui/auth-icons";

interface AuthShellProps {
  children: ReactNode;
  backHref?: string;
  backLabel?: string;
  showOnboardingLink?: boolean;
}

export function AuthShell({
  children,
  backHref = "/home",
  backLabel = "Go to Home",
  showOnboardingLink = false,
}: AuthShellProps) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#F7F8F7] text-[#171A18]">
      {/* Soft ambient lime & blue ecosystem glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 right-[-8%] h-80 w-80 rounded-full bg-[#B7F34A]/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 left-[-6%] h-80 w-80 rounded-full bg-[#8B7CF6]/10 blur-3xl"
      />

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Link
          href="/home"
          className="inline-flex items-center rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#171A18]"
          aria-label="RAFTER home"
        >
          <BrandLogo variant="wordmark" className="h-9 w-auto" priority />
        </Link>

        <div className="flex items-center gap-3">
          {showOnboardingLink && (
            <Link
              href="/onboarding"
              className="hidden rounded-full px-4 py-2 text-sm font-medium text-[#747C76] transition-colors hover:bg-[#EEF1EF] hover:text-[#171A18] sm:inline-flex"
            >
              Onboarding tour
            </Link>
          )}
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E9E6] bg-white px-4 py-2 text-sm font-medium text-[#171A18] shadow-xs transition-colors hover:bg-[#EEF1EF]"
          >
            <span>{backLabel}</span>
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex min-h-[calc(100vh-88px)] w-full max-w-6xl items-center justify-center px-4 pb-12 pt-2 sm:px-6">
        {children}
      </main>
    </div>
  );
}
