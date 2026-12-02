import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/auth/validation";
import { parseInvitationPath, sectionExists, SLUG_PATTERN } from "@/lib/invitation/routing";
import { PACKAGES, type PackageSlug } from "@/lib/invitation/schema";
import { redirectKeepingSession, refreshSession } from "@/lib/supabase/proxy-session";

/**
 * Two jobs:
 *
 * 1. Accounts (/dashboard, /admin, the sign-in pages): keep the couple's
 *    session fresh, send signed-out visitors to /signin and signed-in ones
 *    away from it. This is an optimistic check on the session token only;
 *    every page and action checks again close to the data.
 *
 * 2. Real 404s for invitation URLs.
 *
 * With Cache Components the invitation page sends its static shell first, so
 * a notFound() inside the page can only show the not-found UI with a 200.
 * This proxy answers unknown invitations and sections with a 404 before
 * rendering starts. It asks the database only for the invitation's package
 * (no content) and remembers the answer briefly to stay fast.
 */
export const config = {
  matcher: [
    "/i/:slug",
    "/i/:slug/:path*",
    "/dashboard",
    "/dashboard/:path*",
    "/admin",
    "/admin/:path*",
    "/signin",
    "/signup",
    "/check-email",
    "/forgot-password",
    "/reset-password",
    "/new/finish",
    "/preview/:path*",
  ],
};

/** Pages that need someone signed in. */
const PROTECTED = /^\/(dashboard|admin|reset-password|new\/finish|preview)(\/|$)/;
/** Pages for people who are not signed in yet. */
const GUEST_ONLY = /^\/(signin|signup)$/;

async function accounts(request: NextRequest) {
  const { userId, response } = await refreshSession(request);
  const { pathname, search } = request.nextUrl;

  if (!userId && PROTECTED.test(pathname)) {
    const target = new URL("/signin", request.url);
    target.searchParams.set("next", pathname + search);
    return redirectKeepingSession(target, response);
  }
  if (userId && GUEST_ONLY.test(pathname)) {
    const target = safeNext(request.nextUrl.searchParams.get("next"));
    return redirectKeepingSession(new URL(target, request.url), response);
  }
  return response;
}

const FOUND_TTL = 60_000;
const MISSING_TTL = 15_000;
const routeCache = new Map<string, { pkg: PackageSlug | null; expires: number }>();

/** The package of a published invitation, null if there is none, undefined if unknown (lookup failed). */
async function lookup(slug: string): Promise<PackageSlug | null | undefined> {
  const hit = routeCache.get(slug);
  if (hit && hit.expires > Date.now()) return hit.pkg;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return undefined;

  try {
    const res = await fetch(`${url}/rest/v1/rpc/invitation_route`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ p_slug: slug }),
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return undefined;
    const data = (await res.json()) as { package?: string } | null;
    const pkg =
      data && (PACKAGES as readonly string[]).includes(data.package ?? "")
        ? (data.package as PackageSlug)
        : null;
    routeCache.set(slug, { pkg, expires: Date.now() + (pkg ? FOUND_TTL : MISSING_TTL) });
    return pkg;
  } catch {
    return undefined;
  }
}

function notFound(request: NextRequest) {
  return NextResponse.rewrite(new URL("/invitation-not-found", request.url), { status: 404 });
}

export async function proxy(request: NextRequest) {
  if (!request.nextUrl.pathname.startsWith("/i/")) return accounts(request);

  const path = parseInvitationPath(request.nextUrl.pathname);
  if (!path || !SLUG_PATTERN.test(path.slug)) return notFound(request);

  const pkg = await lookup(path.slug);
  // If the database cannot be reached, let the page decide (it shows its own
  // not-found UI) rather than turning an outage into 404s.
  if (pkg === undefined) return NextResponse.next();
  if (pkg === null) return notFound(request);
  // the link preview (/i/<slug>/preview.png) only needs the invitation to exist
  if (path.segments.length === 1 && path.segments[0] === "preview.png") return NextResponse.next();
  if (!sectionExists(path.segments, pkg)) return notFound(request);
  return NextResponse.next();
}
