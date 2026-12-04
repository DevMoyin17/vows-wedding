export const SITE_NAME = "VOWS";

/**
 * The site's public address. NEXT_PUBLIC_SITE_URL wins; on Vercel without it,
 * the project's production domain; locally, localhost. Never ends in "/".
 */
function siteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  const vercel = process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel.replace(/\/+$/, "")}`;
  return "http://localhost:3000";
}

export const SITE_URL = siteUrl();

export const SITE_DESCRIPTION =
  "VOWS creates cinematic digital wedding invitations: animated envelopes, love stories, countdowns, photo galleries, music and RSVP management in one beautiful link.";

/** The invitation the marketing site links to as its live example. */
export const DEMO_SLUG = "simeon-janet";
