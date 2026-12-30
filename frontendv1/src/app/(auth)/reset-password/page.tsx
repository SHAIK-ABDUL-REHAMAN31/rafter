"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Authentication service is unavailable.");
      return;
    }

    setBusy(true);
    const { error: updateErr } = await supabase.auth.updateUser({ password });
    setBusy(false);

    if (updateErr) {
      setError(updateErr.message);
      return;
    }
    setMessage("Password updated successfully. Redirecting to sign in…");
    window.setTimeout(() => router.push("/signin"), 1500);
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F7F8F7] px-4 py-10">
      <div className="w-full max-w-[420px] rounded-none border border-[#DCE2DE] bg-white p-6">
        <h1 className="text-[22px] font-semibold text-[#171A18]">Set a new password</h1>
        <p className="mt-1 text-[13px] text-[#58605A]">
          Choose a strong password for your Rafter account.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="new-password" className="block text-[13px] text-[#171A18]">
              New password
            </label>
            <input
              id="new-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-none border border-[#DCE2DE] px-3 py-2.5 text-[14px] text-[#171A18]"
            />
          </div>
          <div>
            <label htmlFor="confirm-password" className="block text-[13px] text-[#171A18]">
              Confirm password
            </label>
            <input
              id="confirm-password"
              type="password"
              required
              minLength={8}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="mt-1.5 w-full rounded-none border border-[#DCE2DE] px-3 py-2.5 text-[14px] text-[#171A18]"
            />
          </div>

          {error ? (
            <p className="border-l-2 border-[#D95757] bg-[#FFEFE8] px-3 py-2 text-[13px] text-[#171A18]">
              {error}
            </p>
          ) : null}
          {message ? (
            <p className="border-l-2 border-[#279A54] bg-[#F0FBD9] px-3 py-2 text-[13px] text-[#171A18]">
              {message}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-none bg-[#B7F34A] py-2.5 text-[14px] text-[#141715] transition-colors duration-150 hover:bg-[#A5E83A] disabled:bg-[#EEF1EF] disabled:text-[#58605A]"
          >
            {busy ? "Updating…" : "Update password"}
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
