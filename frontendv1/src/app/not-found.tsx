import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F7F8F7] px-4">
      <div className="w-full max-w-[440px] rounded-none border border-[#DCE2DE] bg-white p-6 text-center">
        <p className="text-[12px] uppercase tracking-wide text-[#58605A] tabular-nums">404</p>
        <h1 className="mt-2 text-[22px] font-semibold text-[#171A18]">Page not found</h1>
        <p className="mt-2 text-[14px] text-[#58605A]">
          The page you are looking for does not exist or has moved.
        </p>
        <Link
          href="/home"
          className="mt-5 inline-flex items-center justify-center rounded-none bg-[#171A18] px-5 py-2.5 text-[13px] text-white hover:bg-[#252A27]"
        >
          Back to Home
        </Link>
      </div>
    </main>
  );
}
