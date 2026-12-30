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
    <div className="min-h-screen bg-[#F7F8F7] text-[#171A18]">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between border-b border-[#E5E9E6] bg-white px-5 py-4 sm:px-8">
        <Link
          href="/home"
          className="inline-flex items-center rounded-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#171A18]"
          aria-label="RAFTER home"
        >
          <BrandLogo variant="wordmark" className="h-9 w-auto" priority />
        </Link>

        <div className="flex items-center gap-3">
          {showOnboardingLink && (
            <Link
              href="/onboarding"
              className="hidden rounded-none px-3.5 py-2 text-[13px] font-normal text-[#58605A] transition-[background-color,color] duration-150 hover:bg-[#EEF1EF] hover:text-[#171A18] sm:inline-flex"
            >
              Onboarding tour
            </Link>
          )}
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 rounded-none border border-[#DCE2DE] bg-white px-4 py-2 text-[13px] font-normal text-[#171A18] transition-[background-color,border-color] duration-150 hover:border-[#171A18] hover:bg-[#EEF1EF]"
          >
            <span>{backLabel}</span>
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>
      </header>

      <main className="mx-auto flex min-h-[calc(100vh-72px)] w-full max-w-6xl items-center justify-center px-4 py-10 sm:px-6">
        {children}
      </main>
    </div>
  );
}
