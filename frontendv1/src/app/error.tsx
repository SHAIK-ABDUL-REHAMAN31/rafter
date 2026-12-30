"use client";

import Link from "next/link";

export default function AppError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F7F8F7] px-4">
      <div className="w-full max-w-[440px] rounded-none border border-[#DCE2DE] bg-white p-6 text-center">
        <p className="text-[12px] uppercase tracking-wide text-[#D95757]">Something went wrong</p>
        <h1 className="mt-2 text-[22px] font-semibold text-[#171A18]">
          Unable to load this view
        </h1>
        <p className="mt-2 text-[14px] text-[#58605A]">
          Please try again or return to the home feed.
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <button
            type="button"
            onClick={reset}
            className="rounded-none bg-[#B7F34A] px-4 py-2 text-[13px] text-[#141715] hover:bg-[#A5E83A]"
          >
            Try again
          </button>
          <Link
            href="/home"
            className="rounded-none border border-[#DCE2DE] px-4 py-2 text-[13px] text-[#171A18] hover:bg-[#EEF1EF]"
          >
            Home
          </Link>
        </div>
      </div>
    </main>
  );
}
