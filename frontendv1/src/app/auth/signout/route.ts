import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  getSupabaseConfig,
  isSupabaseConfigured,
  ONBOARDED_COOKIE,
} from "@/lib/supabase/config";

export async function POST() {
  const cookieStore = await cookies();
  const cookiesToApply: Array<{
    name: string;
    value: string;
    options?: Record<string, unknown>;
  }> = [];

  if (isSupabaseConfigured()) {
    const { url, anonKey } = getSupabaseConfig();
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
              // Applied directly to the JSON response below.
            }
          });
        },
      },
    });

    // Global scope revokes the user's refresh/session tokens in Supabase Auth DB.
    await supabase.auth.signOut({ scope: "global" });
  }

  const response = NextResponse.json({ ok: true });

  cookiesToApply.forEach(({ name, value, options }) => {
    response.cookies.set(name, value, options);
  });

  // Explicitly expire any remaining Supabase session cookies and onboarding cookie.
  cookieStore.getAll().forEach(({ name }) => {
    if (name.startsWith("sb-") || name === ONBOARDED_COOKIE) {
      response.cookies.set(name, "", {
        path: "/",
        maxAge: 0,
        sameSite: "lax",
      });
    }
  });

  return response;
}
