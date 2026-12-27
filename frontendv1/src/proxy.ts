import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  getSupabaseConfig,
  isSupabaseConfigured,
  ONBOARDED_COOKIE,
} from "@/lib/supabase/config";

const AUTH_PAGES = new Set([
  "/signup",
  "/signin",
  "/register",
  "/login",
  "/forgot-password",
]);

const PUBLIC_API_PREFIXES = ["/auth/callback", "/auth/signout", "/api/v1"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (PUBLIC_API_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return NextResponse.next();
  }

  // Normalize legacy route aliases first
  if (pathname === "/register") {
    return NextResponse.redirect(new URL("/signup", request.url));
  }
  if (pathname === "/login") {
    return NextResponse.redirect(new URL("/signin", request.url));
  }
  if (pathname === "/dashboard") {
    return NextResponse.redirect(new URL("/home", request.url));
  }

  let response = NextResponse.next({
    request,
  });

  let user: { user_metadata?: Record<string, unknown> } | null = null;

  if (isSupabaseConfigured()) {
    const { url, anonKey } = getSupabaseConfig();
    const supabase = createServerClient(url, anonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    });

    const { data } = await supabase.auth.getUser();
    user = data.user;
  }

  const isAuthenticated = Boolean(user);
  const isOnboarded =
    request.cookies.get(ONBOARDED_COOKIE)?.value === "1" ||
    user?.user_metadata?.onboarded === true;

  // Root route `/` never renders directly: route to `/signup` or `/home` (or `/onboarding`)
  if (pathname === "/") {
    if (!isAuthenticated) {
      return NextResponse.redirect(new URL("/signup", request.url));
    }
    return NextResponse.redirect(
      new URL(isOnboarded ? "/home" : "/onboarding", request.url),
    );
  }

  // Authenticated users visiting `/signup` or `/signin` go to `/home` or `/onboarding`
  if (AUTH_PAGES.has(pathname)) {
    if (isAuthenticated) {
      return NextResponse.redirect(
        new URL(isOnboarded ? "/home" : "/onboarding", request.url),
      );
    }
    return response;
  }

  // Onboarding requires an authenticated session
  if (pathname === "/onboarding") {
    if (!isAuthenticated) {
      return NextResponse.redirect(new URL("/signup", request.url));
    }
    return response;
  }

  // All remaining app routes require authentication
  if (!isAuthenticated) {
    return NextResponse.redirect(new URL("/signup", request.url));
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff2)$).*)",
  ],
};
