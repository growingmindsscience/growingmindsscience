import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isClassPath, signInNext } from "@/lib/class-paths";
import { CLASS_PREVIEW_PATHS } from "@/lib/class-preview";

/**
 * Refreshes the Supabase session on every request and guards the app.
 * Signed-out visitors to a signed-in section are redirected to sign in; an
 * address the app does not have gets the not-found page. Paths here are
 * relative to basePath (/nsc).
 */
// Exact-match public routes plus prefix-match public sections.
const PUBLIC_EXACT = new Set([
  "/",
  "/evidence",
  // Each class's free lesson; a preview page serves only that class's flagged lesson.
  ...Object.values(CLASS_PREVIEW_PATHS),
]);
const PUBLIC_PREFIXES = [
  "/login",
  "/signup",
  "/class-login",
  "/class-signup",
  "/auth",
  "/reset",
  "/gift", // gifting needs no account; buy + printable card are public
  "/redeem", // renders its own sign-in prompt; the action gates with requireAuth
  "/activities", // Activity Library browse/detail are public SEO surfaces; depth gates via entitlements
  "/worried", // Navigator is free and anonymous by design (plan 3.3)
  "/api/stripe-webhook",
  "/api/cron", // guarded by its own CRON_SECRET bearer check
  "/api/email/unsubscribe", // token-authenticated, clicked from mail clients
  "/api/entitlements", // self-gating: returns authenticated:false, never redirects
  "/api/classes", // class playback/progress handlers return JSON auth errors themselves
];
// /admin is intentionally NOT public: middleware sends signed-out visitors to
// /login, and requireAdmin 404s any signed-in non-admin.

/** Whether a signed-out visitor may open `path` (relative to /nsc). */
export function isPublicPath(path: string): boolean {
  return PUBLIC_EXACT.has(path) ||
    PUBLIC_PREFIXES.some((p) => path === p || path.startsWith(p + "/"));
}

/**
 * The sections that need an account. Every route in app/ is either public
 * above or inside one of these; tests/public-paths.test.ts fails when a new
 * route is neither, so a page cannot slip past the sign-in by being forgotten.
 */
const SIGNED_IN_SECTIONS = ["/app", "/admin", "/api"];

/**
 * Whether a signed-out visitor to `path` is sent to sign in first. Anything
 * else that is not public is no page at all: an old or mistyped link used to
 * land on the Tallykin sign-in, whichever part of the site it was for.
 */
export function needsSignIn(path: string): boolean {
  if (isPublicPath(path)) return false;
  let decoded: string;
  try {
    decoded = decodeURIComponent(path);
  } catch {
    return true;
  }
  return SIGNED_IN_SECTIONS.some((section) => decoded === section || decoded.startsWith(`${section}/`));
}

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  if (!user && needsSignIn(path)) {
    const url = request.nextUrl.clone();
    url.pathname = isClassPath(path) ? "/class-login" : "/login";
    // Drop the original query: it travels inside `next`, never beside it.
    url.search = "";
    url.searchParams.set("next", signInNext(path, request.nextUrl.search));
    return NextResponse.redirect(url);
  }

  return response;
}
