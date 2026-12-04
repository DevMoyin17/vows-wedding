import { sceneFromSegment, SLUGS } from "@/features/guest/lib/routes";
import { buildSections, sectionFor } from "@/features/guest/lib/sections";
import { featuresFor } from "./packages";
import type { PackageSlug } from "./schema";

/**
 * Pure rules for which /i/... URLs exist. Used by the request proxy to send a
 * real 404 before the page starts streaming, and mirrored by the page itself.
 */

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export type InvitationPath = { slug: string; segments: string[] };

/** "/i/simeon-janet/rsvp" → { slug: "simeon-janet", segments: ["rsvp"] }; null if not an invitation path. */
export function parseInvitationPath(pathname: string): InvitationPath | null {
  let path: string;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  const parts = path.split("/").filter(Boolean);
  if (parts[0] !== "i" || !parts[1]) return null;
  return { slug: parts[1].toLowerCase(), segments: parts.slice(2) };
}

/**
 * First path segments the main site uses itself, so no invitation can live at
 * /<name>: every top-level route, public folders, and the section names (an
 * invitation subdomain serves those at its root). The reserved_slugs table
 * holds the same names so the address check refuses them.
 */
export const SITE_PATHS: ReadonlySet<string> = new Set([
  // app routes
  "admin",
  "api",
  "auth",
  "c",
  "check-email",
  "dashboard",
  "designs",
  "forgot-password",
  "i",
  "invitation-ended",
  "invitation-not-found",
  "new",
  "p",
  "pay",
  "preview",
  "privacy",
  "reset-password",
  "s",
  "signin",
  "signup",
  "terms",
  // public folders and files
  "assets",
  "icons",
  "favicon",
  "robots",
  "sitemap",
  "manifest",
  "opengraph-image",
  "icon",
  "apple-icon",
  // invitation sections
  ...Object.values(SLUGS).filter(Boolean),
]);

/** "/simeon-janet/rsvp" → { slug, segments: ["rsvp"] }; null for the site's own paths. */
export function parseRootInvitationPath(pathname: string): InvitationPath | null {
  let path: string;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  const parts = path.split("/").filter(Boolean);
  const first = parts[0]?.toLowerCase();
  if (!first || SITE_PATHS.has(first) || !SLUG_PATTERN.test(first)) return null;
  return { slug: first, segments: parts.slice(1) };
}

/** Whether `segments` name a section this package includes ([] is the envelope). */
export function sectionExists(segments: string[], pkg: PackageSlug): boolean {
  if (segments.length === 0) return true;
  if (segments.length > 1) return false;
  const segment = segments[0]!;
  const scene = sceneFromSegment(segment);
  if (scene === 1 || segment === SLUGS[1]) return false;
  return !!sectionFor(buildSections(featuresFor(pkg), ""), scene);
}
