/**
 * Clean, readable URLs for an invitation. Every section lives under the
 * couple's invitation base (/i/<slug>) so the marketing site owns `/`.
 *
 * Scene numbers are historical and skip 5 (a removed section). They are kept
 * because scene CSS classes and analytics refer to them.
 */
export type SceneNumber = 1 | 2 | 3 | 4 | 6 | 7 | 8 | 9;

export const SLUGS: Record<SceneNumber, string> = {
  1: "",
  2: "the-couple",
  3: "save-the-date",
  4: "our-story",
  6: "wedding-details",
  7: "photographs",
  8: "rsvp",
  9: "with-love",
};

export function invitationBase(slug: string): string {
  return `/i/${slug}`;
}

/** The scene for a section slug (the last URL segment); unknown or empty → 1. */
export function sceneFromSegment(segment: string | undefined): SceneNumber {
  if (!segment) return 1;
  const hit = (Object.entries(SLUGS) as [string, string][]).find(([, s]) => s === segment);
  return hit ? (Number(hit[0]) as SceneNumber) : 1;
}

/** The scene for a full pathname under `base`. */
export function sceneFromPath(pathname: string, base: string): SceneNumber {
  let clean: string;
  try {
    clean = decodeURIComponent(pathname);
  } catch {
    clean = pathname; // malformed %-encoding: fall back to the raw path
  }
  clean = clean.replace(/\/+$/, "");
  if (clean === base || !clean.startsWith(`${base}/`)) return 1;
  return sceneFromSegment(
    clean
      .slice(base.length + 1)
      .split("/")
      .pop(),
  );
}

export function pathFor(n: SceneNumber, base: string): string {
  // base is "" on the couple's own subdomain, where the opening is "/"
  return n === 1 ? base || "/" : `${base}/${SLUGS[n]}`;
}
