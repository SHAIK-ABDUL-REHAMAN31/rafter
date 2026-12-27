"use client";

import { createSupabaseBrowserClient } from "./client";
import { getSupabaseConfig } from "./config";

export type OAuthProvider = "google" | "github";

const PROVIDER_LABEL: Record<OAuthProvider, string> = {
  google: "Google",
  github: "GitHub",
};

/**
 * Starts a Supabase OAuth sign-in flow after verifying the provider is enabled.
 * Returns an error message string if sign-in cannot start, or null on redirect.
 */
export async function signInWithSupabaseOAuth(
  provider: OAuthProvider,
): Promise<string | null> {
  const supabase = createSupabaseBrowserClient();
  if (!supabase) {
    return "Supabase is not connected yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to frontendv1/.env.local.";
  }

  const { url, anonKey } = getSupabaseConfig();
  try {
    const settingsRes = await fetch(`${url}/auth/v1/settings`, {
      headers: { apikey: anonKey },
    });
    if (settingsRes.ok) {
      const settings = (await settingsRes.json()) as {
        external?: Record<string, boolean>;
      };
      if (settings.external && settings.external[provider] === false) {
        return `${PROVIDER_LABEL[provider]} OAuth is currently turned OFF in your Supabase project. Enable ${PROVIDER_LABEL[provider]} under Authentication → Sign In / Providers in Supabase Dashboard.`;
      }
    }
  } catch {
    // Proceed with Supabase OAuth redirect if settings pre-check is unreachable.
  }

  const { error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
      queryParams:
        provider === "google" ? { prompt: "select_account" } : undefined,
    },
  });

  return error ? error.message : null;
}
