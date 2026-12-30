"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  EyeIcon,
  EyeOffIcon,
  GitHubIcon,
  GoogleIcon,
} from "@/components/ui/auth-icons";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { ONBOARDED_COOKIE } from "@/lib/supabase/config";
import { signInWithSupabaseOAuth, type OAuthProvider } from "@/lib/supabase/oauth";

export function SignInForm({ initialError = null }: { initialError?: string | null }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<OAuthProvider | null>(null);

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

    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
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
    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setLoading(false);

    if (signInError) {
      setError(signInError.message);
      return;
    }

    const hasCookie = document.cookie.includes(`${ONBOARDED_COOKIE}=1`);
    const isOnboarded = data.user?.user_metadata?.onboarded === true || hasCookie;

    router.push(isOnboarded ? "/home" : "/onboarding");
    router.refresh();
  }

  return (
    <div>
      <div className="text-center">
        <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-[#171A18]">
          Welcome Back
        </h1>
        <p className="mt-1.5 text-sm text-[#747C76]">Please sign in to your account</p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-3.5">
        <div>
          <label htmlFor="signin-email" className="sr-only">
            Email address
          </label>
          <input
            id="signin-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-none border border-[#DCE2DE] bg-[#F7F8F7] px-4 py-3 text-[14px] text-[#171A18] placeholder:text-[#747C76] transition-[border-color,background-color] duration-150 focus:border-[#171A18] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <div className="relative">
            <label htmlFor="signin-password" className="sr-only">
              Password
            </label>
            <input
              id="signin-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Password"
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
          <div className="mt-2 flex justify-end">
            <Link
              href="/forgot-password"
              className="text-[12px] font-normal text-[#58605A] hover:text-[#171A18] hover:underline"
            >
              Forgot password?
            </Link>
          </div>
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
          {loading ? "Signing in..." : "Sign In"}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-[#E5E9E6]" />
        <span className="text-[12px] font-normal text-[#58605A]">Or Login with</span>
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
        Don&apos;t have an account?{" "}
        <Link
          href="/signup"
          className="font-semibold text-[#171A18] underline-offset-4 hover:underline"
        >
          Signup
        </Link>
      </p>
    </div>
  );
}
