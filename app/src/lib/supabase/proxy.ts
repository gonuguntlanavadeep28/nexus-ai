import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { env, isSupabaseConfigured, supabaseAnonKey } from "@/lib/env";

const PROTECTED_PREFIXES = ["/dashboard", "/onboarding", "/profile", "/mentor", "/ai", "/community", "/discussions", "/notifications", "/admin", "/resume", "/interviews", "/roadmap"];
const AUTH_PAGES = ["/login", "/register"];

/**
 * Session refresh + route protection (Next 16 proxy convention).
 * - Refreshes the Supabase session cookie on every matched request.
 * - Unauthenticated users hitting protected routes go to /login?next=...
 * - Authenticated users hitting /login or /register go to /dashboard
 *   (the dashboard itself routes onboarding-incomplete users onward).
 * - When Supabase is NOT configured, requests pass through untouched and
 *   pages render their honest "accounts not connected yet" state. No fake
 *   session is ever invented here.
 */
export async function updateSession(request: NextRequest) {
  // CSRF defence-in-depth (Phase 11): cookie-authenticated mutations must
  // come from our own origin. Bearer API clients send no Origin and are
  // unaffected; browsers always send Origin on cross-site POSTs. SameSite
  // session cookies are the first layer, this is the second.
  if (!["GET", "HEAD", "OPTIONS"].includes(request.method)) {
    const origin = request.headers.get("origin");
    if (origin) {
      let originHost: string | null = null;
      try { originHost = new URL(origin).host; } catch { originHost = null; }
      const host = request.headers.get("host") ?? request.nextUrl.host;
      if (!originHost || originHost !== host) {
        return NextResponse.json(
          { error: { code: "forbidden", message: "Cross-origin request blocked." } },
          { status: 403 },
        );
      }
    }
    if (request.headers.get("sec-fetch-site") === "cross-site") {
      return NextResponse.json(
        { error: { code: "forbidden", message: "Cross-site request blocked." } },
        { status: 403 },
      );
    }
  }

  let response = NextResponse.next({ request });

  if (!isSupabaseConfigured) return response;

  const supabase = createServerClient(env.NEXT_PUBLIC_SUPABASE_URL!, supabaseAnonKey!, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  // getUser() validates the JWT with Supabase Auth (never trust cookie data
  // alone for authorisation decisions).
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (!user && isProtected) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("next", `${pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(url);
  }

  if (user && AUTH_PAGES.includes(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}
