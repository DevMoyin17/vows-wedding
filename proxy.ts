import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/auth/validation";
import {
  parseInvitationPath,
  parseRootInvitationPath,
  sectionExists,
  SLUG_PATTERN,
} from "@/lib/invitation/routing";
import { PACKAGES, type PackageSlug } from "@/lib/invitation/schema";
import { slugFromHost } from "@/lib/invitation/hosts";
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
 * 3. Couples' own addresses. Without ROOT_DOMAIN an invitation lives on the
 *    main site at /<slug> and /<slug>/<section> (served from /c/<slug>/…).
 *    With ROOT_DOMAIN set, <slug>.<root>/ and <slug>.<root>/<section> are
 *    served from /s/<slug>/…, and /<slug> on the main site redirects there.
 *    Old /i/<slug> links redirect to whichever address is current.
 *
 * With Cache Components the invitation page sends its static shell first, so
 * a notFound() inside the page can only show the not-found UI with a 200.
 * This proxy answers unknown invitations and sections with a 404 before
 * rendering starts. It asks the database only for the invitation's package
 * (no content) and remembers the answer briefly to stay fast.
 */
export const config = {
  // every page: an invitation can be any top-level name (/<slug>). Files
  // (anything with a dot), Next's own assets and the API skip the proxy.
  matcher: ["/((?!_next/|api/|assets/|icons/)[^.]*)"],
};

/** Pages that need someone signed in. */
const PROTECTED = /^\/(dashboard|admin|reset-password|new\/finish|preview)(\/|$)/;
/** Pages whose session the proxy keeps fresh. */
const ACCOUNT =
  /^\/(dashboard|admin|signin|signup|check-email|forgot-password|reset-password|new\/finish|preview)(\/|$)/;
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
/** a live invitation's package, "archived" once it has ended, or null */
type Route = PackageSlug | "archived" | null;
const routeCache = new Map<string, { pkg: Route; expires: number }>();

/** The package of a published invitation, null if there is none, undefined if unknown (lookup failed). */
async function lookup(slug: string): Promise<Route | undefined> {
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
    const data = (await res.json()) as { package?: string; archived?: boolean } | null;
    const pkg: Route = data?.archived
      ? "archived"
      : data && (PACKAGES as readonly string[]).includes(data.package ?? "")
        ? (data.package as PackageSlug)
        : null;
    routeCache.set(slug, { pkg, expires: Date.now() + (pkg ? FOUND_TTL : MISSING_TTL) });
    return pkg;
  } catch {
    return undefined;
  }
}

/**
 * A prerendered page sent with a real status: "invitation not found" (404)
 * or "this celebration has passed" (410). A rewrite cannot carry the status
 * (the page is served from the cache with 200), so its HTML is fetched once
 * from this same server, kept for a few minutes, and returned with the
 * status. If that fetch fails, the rewrite still shows the right page.
 */
const PAGE_TTL = 5 * 60_000;
const pageHtml = new Map<string, { html: string; expires: number }>();

async function staticPage(request: NextRequest, path: string, status: number) {
  const page = new URL(path, request.url);
  let hit = pageHtml.get(path);
  if (!hit || hit.expires < Date.now()) {
    try {
      const res = await fetch(new URL(path, request.nextUrl.origin), {
        cache: "no-store",
        signal: AbortSignal.timeout(2500),
      });
      if (res.ok) {
        hit = { html: await res.text(), expires: Date.now() + PAGE_TTL };
        pageHtml.set(path, hit);
      }
    } catch {
      /* fall back to the rewrite below */
    }
  }
  if (hit) {
    return new NextResponse(hit.html, {
      status,
      headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
    });
  }
  return NextResponse.rewrite(page, { status });
}

const notFound = (request: NextRequest) => staticPage(request, "/invitation-not-found", 404);
const ended = (request: NextRequest) => staticPage(request, "/invitation-ended", 410);

/** Root and section paths: only invitation subdomains use them here. */
const SUBDOMAIN_PATH =
  /^\/(the-couple|save-the-date|our-story|wedding-details|photographs|rsvp|with-love)?\/?$/;

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hostSlug = slugFromHost(request.headers.get("host"));
  const root = process.env.ROOT_DOMAIN?.trim().toLowerCase();

  if (hostSlug) {
    // <slug>.<root>/i/<slug>/x (links drawn before hydration) → <slug>.<root>/x
    const prefix = `/i/${hostSlug}`;
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
      const rest = pathname.slice(prefix.length) || "/";
      if (INVITATION_FILES.has(rest.slice(1))) return NextResponse.next();
      return NextResponse.redirect(new URL(rest + search, request.url), 308);
    }
    if (!SUBDOMAIN_PATH.test(pathname)) return notFound(request);
    const section = pathname === "/" ? "" : pathname.replace(/\/$/, "");
    const checked = await invitation(request, `${prefix}${section}`);
    if (checked) return checked;
    // /s/<slug> draws the same invitation with its section URLs at the root
    return NextResponse.rewrite(new URL(`/s/${hostSlug}${section}${search}`, request.url));
  }

  // /s/<slug> and /c/<slug> are only reached by the rewrites here
  if (/^\/[sc](\/|$)/.test(pathname)) return notFound(request);

  if (pathname.startsWith("/i/")) {
    // old /i/<slug> links move to the couple's current address
    const path = parseInvitationPath(pathname);
    if (path && SLUG_PATTERN.test(path.slug) && !INVITATION_FILES.has(path.segments[0] ?? "")) {
      const rest = path.segments.length ? `/${path.segments.join("/")}` : "";
      const target = root
        ? `https://${path.slug}.${root}${rest || "/"}${search}`
        : new URL(`/${path.slug}${rest}${search}`, request.url);
      return NextResponse.redirect(target, 308);
    }
    // the link preview image and calendar file stay at /i/<slug>/…
    return (await invitation(request, pathname)) ?? NextResponse.next();
  }

  const path = parseRootInvitationPath(pathname);
  if (!path) return ACCOUNT.test(pathname) ? accounts(request) : NextResponse.next();

  const rest = path.segments.length ? `/${path.segments.join("/")}` : "";
  if (root) {
    return NextResponse.redirect(`https://${path.slug}.${root}${rest || "/"}${search}`, 308);
  }
  const checked = await invitation(request, `/i/${path.slug}${rest}`);
  if (checked) return checked;
  return NextResponse.rewrite(new URL(`/c/${path.slug}${rest}${search}`, request.url));
}

/**
 * Files served at /i/<slug>/<file> rather than redirected to the couple's
 * address: the link preview image and the calendar file. (The matcher skips
 * paths with a dot today; this keeps them safe if that changes.)
 */
const INVITATION_FILES: ReadonlySet<string> = new Set(["preview.jpg", "preview.png", "event.ics"]);

/** A 404 response for an unknown invitation or section, or null to carry on. */
async function invitation(request: NextRequest, pathname: string): Promise<NextResponse | null> {
  const path = parseInvitationPath(pathname);
  if (!path || !SLUG_PATTERN.test(path.slug)) return notFound(request);

  const pkg = await lookup(path.slug);
  // If the database cannot be reached, let the page decide (it shows its own
  // not-found UI) rather than turning an outage into 404s.
  if (pkg === undefined) return null;
  if (pkg === null) return notFound(request);
  if (pkg === "archived") return ended(request);
  // the link preview and calendar file (/i/<slug>/preview.png, event.ics) only need the invitation to exist
  if (path.segments.length === 1 && INVITATION_FILES.has(path.segments[0]!)) return null;
  if (!sectionExists(path.segments, pkg)) return notFound(request);
  return null;
}
