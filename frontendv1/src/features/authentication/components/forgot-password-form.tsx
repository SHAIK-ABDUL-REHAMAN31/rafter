"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircleIcon } from "@/components/ui/auth-icons";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError(
        "Supabase is not connected yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to frontendv1/.env.local.",
      );
      return;
    }

    setError(null);
    setLoading(true);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/callback?next=/settings/security`,
    });
    setLoading(false);

    if (resetError) {
      setError(resetError.message);
      return;
    }

    setSent(true);
  }

  return (
    <div>
      {!sent ? (
        <>
          <div className="text-center">
            <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-[#171A18]">
              Forgot Password?
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-[#747C76]">
              Enter your email address and we&apos;ll send a secure reset link.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-4">
            <div>
              <label htmlFor="forgot-email" className="sr-only">
                Email Address
              </label>
              <input
                id="forgot-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-none border border-[#DCE2DE] bg-[#F7F8F7] px-4 py-3 text-[14px] text-[#171A18] placeholder:text-[#747C76] transition-[border-color,background-color] duration-150 focus:border-[#171A18] focus:bg-white focus:outline-none"
              />
            </div>

            {error && (
              <p
                role="alert"
                aria-live="polite"
                className="rounded-none border-l-2 border-[#D95757] bg-[#FFEFE8] px-3.5 py-2.5 text-[12px] font-normal text-[#171A18]"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-1 inline-flex w-full items-center justify-center rounded-none bg-[#B7F34A] px-6 py-3 text-[14px] font-normal text-[#171A18] transition-[background-color] duration-150 hover:bg-[#A5E83A] disabled:opacity-60"
            >
              {loading ? "Sending..." : "Send Reset Link"}
            </button>
          </form>
        </>
      ) : (
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-none border border-[#DCEFB4] bg-[#F0FBD9] text-[#279A54]">
            <CheckCircleIcon className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-[22px] font-semibold tracking-tight text-[#171A18]">
            Check Your Inbox
          </h1>
          <p className="mt-2 text-[13px] leading-relaxed text-[#58605A]">
            If an account exists for <span className="font-semibold text-[#171A18]">{email}</span>,
            we&apos;ve sent instructions to reset your password.
          </p>
          <button
            type="button"
            onClick={() => setSent(false)}
            className="mt-6 inline-flex w-full items-center justify-center rounded-none border border-[#DCE2DE] bg-white px-6 py-3 text-[14px] font-normal text-[#171A18] hover:bg-[#F7F8F7]"
          >
            Resend Reset Link
          </button>
        </div>
      )}

      <p className="mt-6 text-center text-xs font-medium text-[#747C76]">
        Remembered your password?{" "}
        <Link
          href="/signin"
          className="font-semibold text-[#171A18] underline-offset-4 hover:underline"
        >
          Back to Sign In
        </Link>
      </p>
    </div>
  );
}
