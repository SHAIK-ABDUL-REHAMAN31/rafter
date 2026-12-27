"use client";

import { manrope } from "@/lib/fonts";
import "./globals.css";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" className={`${manrope.variable} ${manrope.className} h-full antialiased`}>
      <body className="min-h-full flex flex-col items-center justify-center bg-[#F7F8F7] p-6 text-[#171A18] font-sans font-normal">
        <h2 className="text-xl font-medium">Something went wrong</h2>
        <button
          type="button"
          onClick={() => reset()}
          className="mt-4 rounded-full bg-[#B7F34A] px-5 py-2.5 text-sm font-normal text-[#171A18]"
        >
          Try again
        </button>
      </body>
    </html>
  );
}
