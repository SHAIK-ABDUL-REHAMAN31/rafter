"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  CheckCircleIcon,
  EyeIcon,
  EyeOffIcon,
  GitHubIcon,
  GoogleIcon,
} from "@/components/ui/auth-icons";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { signInWithSupabaseOAuth, type OAuthProvider } from "@/lib/supabase/oauth";
import { useRafterDemo } from "@/providers/rafter-demo-provider";

export function CreateAccountForm({ initialError = null }: { initialError?: string | null }) {
  const router = useRouter();
  const { updateUser } = useRafterDemo();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<OAuthProvider | null>(null);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null);

  async function handleOAuth(provider: OAuthProvider) {
    setError(null);
    setOauthLoading(provider);
    const oauthError = await signInWithSupabaseOAuth(provider);
    if (oauthError) {
      setOauthLoading(null);
      setError(oauthError);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!fullName.trim()) {
      setError("Please enter your full name.");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError(
        "Supabase is not connected yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to frontendv1/.env.local.",
      );
      return;
    }

    setLoading(true);
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          onboarded: false,
        },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    setLoading(false);

    if (signUpError) {
      setError(signUpError.message);
      return;
    }

    updateUser({ name: fullName.trim() });

    if (data.session) {
      router.push("/onboarding");
      router.refresh();
      return;
    }

    setConfirmationEmail(email.trim());
  }

  if (confirmationEmail) {
    return (
      <div className="text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-none border border-[#DCEFB4] bg-[#F0FBD9] text-[#279A54]">
          <CheckCircleIcon className="h-6 w-6" />
        </div>
        <h1 className="mt-5 text-[22px] font-semibold tracking-tight text-[#171A18]">
          Verify your email
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-[#58605A]">
          We sent a confirmation link to{" "}
          <span className="font-semibold text-[#171A18]">{confirmationEmail}</span>. Open it to
          finish creating your account and continue to onboarding.
        </p>
        <div className="mt-6 flex flex-col gap-2.5">
          <Link
            href="/signin"
            className="inline-flex w-full items-center justify-center rounded-none bg-[#B7F34A] px-6 py-3 text-[14px] font-normal text-[#171A18] transition-[background-color] duration-150 hover:bg-[#A5E83A]"
          >
            Go to Sign In
          </Link>
          <button
            type="button"
            onClick={() => setConfirmationEmail(null)}
            className="inline-flex w-full items-center justify-center rounded-none border border-[#DCE2DE] bg-white px-6 py-3 text-[14px] font-normal text-[#171A18] hover:bg-[#F7F8F7]"
          >
            Use a different email
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="text-center">
        <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-[#171A18]">
          Create Account
        </h1>
        <p className="mt-1.5 text-sm text-[#747C76]">
          Join Rafter and build your next chapter
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-3.5">
        <div>
          <label htmlFor="signup-full-name" className="sr-only">
            Full Name
          </label>
          <input
            id="signup-full-name"
            name="fullName"
            type="text"
            autoComplete="name"
            placeholder="Full name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full rounded-none border border-[#DCE2DE] bg-[#F7F8F7] px-4 py-3 text-[14px] text-[#171A18] placeholder:text-[#747C76] transition-[border-color,background-color] duration-150 focus:border-[#171A18] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="signup-email" className="sr-only">
            Email address
          </label>
          <input
            id="signup-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-none border border-[#DCE2DE] bg-[#F7F8F7] px-4 py-3 text-[14px] text-[#171A18] placeholder:text-[#747C76] transition-[border-color,background-color] duration-150 focus:border-[#171A18] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="relative">
          <label htmlFor="signup-password" className="sr-only">
            Password
          </label>
          <input
            id="signup-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Password (min. 8 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-none border border-[#DCE2DE] bg-[#F7F8F7] py-3 pl-4 pr-11 text-[14px] text-[#171A18] placeholder:text-[#747C76] transition-[border-color,background-color] duration-150 focus:border-[#171A18] focus:bg-white focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-none p-1.5 text-[#58605A] hover:bg-[#EEF1EF] hover:text-[#171A18]"
          >
            {showPassword ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
          </button>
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
          disabled={loading || oauthLoading !== null}
          className="mt-1 inline-flex w-full items-center justify-center rounded-none bg-[#B7F34A] px-6 py-3 text-[14px] font-normal text-[#171A18] transition-[background-color] duration-150 hover:bg-[#A5E83A] disabled:opacity-60"
        >
          {loading ? "Creating account..." : "Sign Up"}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-[#E5E9E6]" />
        <span className="text-[12px] font-normal text-[#58605A]">Or Sign up with</span>
        <span className="h-px flex-1 bg-[#E5E9E6]" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => void handleOAuth("google")}
          disabled={loading || oauthLoading !== null}
          className="inline-flex items-center justify-center gap-2 rounded-none border border-[#DCE2DE] bg-white px-4 py-2.5 text-[13px] font-normal text-[#171A18] transition-[background-color,border-color] duration-150 hover:border-[#171A18] hover:bg-[#F7F8F7] disabled:opacity-60"
        >
          <GoogleIcon className="h-4 w-4" />
          <span>{oauthLoading === "google" ? "Connecting..." : "Google"}</span>
        </button>
        <button
          type="button"
          onClick={() => void handleOAuth("github")}
          disabled={loading || oauthLoading !== null}
          className="inline-flex items-center justify-center gap-2 rounded-none border border-[#DCE2DE] bg-white px-4 py-2.5 text-[13px] font-normal text-[#171A18] transition-[background-color,border-color] duration-150 hover:border-[#171A18] hover:bg-[#F7F8F7] disabled:opacity-60"
        >
          <GitHubIcon className="h-4 w-4" />
          <span>{oauthLoading === "github" ? "Connecting..." : "GitHub"}</span>
        </button>
      </div>

      <p className="mt-6 text-center text-xs font-medium text-[#747C76]">
        Already have an account?{" "}
        <Link
          href="/signin"
          className="font-semibold text-[#171A18] underline-offset-4 hover:underline"
        >
          Sign In
        </Link>
      </p>
    </div>
  );
}
