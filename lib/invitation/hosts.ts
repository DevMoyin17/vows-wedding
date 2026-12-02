/**
 * Invitation addresses. With ROOT_DOMAIN set (e.g. "vows.ng") every invitation
 * lives on its own subdomain, https://ada-and-tobi.vows.ng; without it (local
 * development, previews before the domain exists) it lives at /i/<slug> on
 * the main site. Server-only: ROOT_DOMAIN is not exposed to the browser.
 */
import { SITE_URL } from "@/lib/site";
import { SLUG_PATTERN } from "@/lib/invitation/routing";

/** Subdomains that belong to the platform, never to an invitation. */
const PLATFORM_SUBDOMAINS = new Set(["www", "app", "admin", "api", "mail", "static", "assets"]);

export function rootDomain(): string | null {
  const root = process.env.ROOT_DOMAIN?.trim()
    .toLowerCase()
    .replace(/^\.+|\.+$/g, "");
  return root ? root : null;
}

/** The invitation slug a request host points at, or null for the main site. */
export function slugFromHost(host: string | null | undefined, root = rootDomain()): string | null {
  if (!host || !root) return null;
  const name = host.toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");
  if (!name.endsWith(`.${root}`)) return null;
  const label = name.slice(0, -(root.length + 1));
  if (!label || label.includes(".") || PLATFORM_SUBDOMAINS.has(label)) return null;
  return SLUG_PATTERN.test(label) ? label : null;
}

/** The public address of an invitation, for links shown to couples and guests. */
export function invitationUrl(slug: string, root = rootDomain()): string {
  return root ? `https://${slug}.${root}` : `${SITE_URL.replace(/\/$/, "")}/i/${slug}`;
}
