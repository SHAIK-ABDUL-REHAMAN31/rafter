"use client";

import { useState } from "react";
import Link from "next/link";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function VerifyEmailPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    setError(null);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Authentication service is unavailable.");
      return;
    }
    setBusy(true);
    const { error: resendErr } = await supabase.auth.resend({
      type: "signup",
      email: email.trim(),
    });
    setBusy(false);
    if (resendErr) {
      setError(resendErr.message);
      return;
    }
    setStatus("Verification link sent. Check your inbox and spam folder.");
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F7F8F7] px-4 py-10">
      <div className="w-full max-w-[420px] rounded-none border border-[#DCE2DE] bg-white p-6">
        <h1 className="text-[22px] font-semibold text-[#171A18]">Verify your email</h1>
        <p className="mt-1.5 text-[13px] leading-relaxed text-[#58605A]">
          Click the confirmation link we sent to activate your Rafter account. Didn&apos;t
          receive it? Enter your email below to resend.
        </p>

        <form onSubmit={handleResend} className="mt-5 space-y-3">
          <label htmlFor="verify-email" className="block text-[13px] text-[#171A18]">
            Email address
          </label>
          <input
            id="verify-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-none border border-[#DCE2DE] px-3 py-2.5 text-[14px] text-[#171A18]"
          />

          {error ? (
            <p className="border-l-2 border-[#D95757] bg-[#FFEFE8] px-3 py-2 text-[13px] text-[#171A18]">
              {error}
            </p>
          ) : null}
          {status ? (
            <p className="border-l-2 border-[#279A54] bg-[#F0FBD9] px-3 py-2 text-[13px] text-[#171A18]">
              {status}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-none bg-[#B7F34A] py-2.5 text-[14px] text-[#141715] transition-colors duration-150 hover:bg-[#A5E83A] disabled:bg-[#EEF1EF] disabled:text-[#58605A]"
          >
            {busy ? "Sending…" : "Resend verification email"}
          </button>
        </form>

        <p className="mt-4 text-center text-[13px] text-[#58605A]">
          <Link href="/signin" className="text-[#171A18] underline underline-offset-2">
            Back to sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
