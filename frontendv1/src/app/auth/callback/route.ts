import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  getSupabaseConfig,
  isSupabaseConfigured,
  ONBOARDED_COOKIE,
} from "@/lib/supabase/config";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next");
  const oauthError =
    searchParams.get("error_description") ?? searchParams.get("error");

  if (oauthError) {
    return NextResponse.redirect(
      `${origin}/signin?error=${encodeURIComponent(oauthError)}`,
    );
  }

  if (!code) {
    return NextResponse.redirect(`${origin}/signup?error=missing_oauth_code`);
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(`${origin}/signup?error=supabase_not_configured`);
  }

  const { url, anonKey } = getSupabaseConfig();
  const cookieStore = await cookies();
  const cookiesToApply: Array<{
    name: string;
    value: string;
    options?: Record<string, unknown>;
  }> = [];

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach((cookie) => {
          cookiesToApply.push(cookie);
          try {
            cookieStore.set(cookie.name, cookie.value, cookie.options);
          } catch {
            // Ignored if cookies() is read-only; cookies are applied to the redirect response below.
          }
        });
      },
    },
  });

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.user) {
    return NextResponse.redirect(
      `${origin}/signin?error=${encodeURIComponent(error?.message ?? "auth_callback_failed")}`,
    );
  }

  const isOnboarded = data.user.user_metadata?.onboarded === true;
  const target =
    next && next.startsWith("/")
      ? next
      : isOnboarded
        ? "/home"
        : "/onboarding";

  const redirectResponse = NextResponse.redirect(`${origin}${target}`);

  cookiesToApply.forEach(({ name, value, options }) => {
    redirectResponse.cookies.set(name, value, options);
  });

  if (isOnboarded) {
    redirectResponse.cookies.set(ONBOARDED_COOKIE, "1", {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });
  }

  return redirectResponse;
}
