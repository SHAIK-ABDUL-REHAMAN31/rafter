"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-[#F7F8F7] px-4 text-[#171A18] font-sans">
        <div className="w-full max-w-[440px] rounded-none border border-[#DCE2DE] bg-white p-6 text-center">
          <p className="text-[12px] uppercase tracking-wide text-[#D95757]">Application error</p>
          <h1 className="mt-2 text-[22px] font-semibold">Something went wrong</h1>
          <p className="mt-2 text-[14px] text-[#58605A]">
            An unexpected error interrupted this page. Try reloading below.
          </p>
          <button
            type="button"
            onClick={reset}
            className="mt-5 rounded-none bg-[#B7F34A] px-5 py-2.5 text-[13px] text-[#141715]"
          >
            Reload
          </button>
        </div>
      </body>
    </html>
  );
}
