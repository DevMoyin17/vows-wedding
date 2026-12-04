import type { HideableSection, PackageSlug } from "./schema";

/**
 * What each tier unlocks on the guest invitation. Mirrors the pricing on the
 * landing page (features/marketing/content.ts). Sections a tier does not
 * include are not rendered, not listed in the menu and have no URL.
 */
export type Features = {
  /** "Our Love Story" section. */
  story: boolean;
  /** Photo gallery section. */
  gallery: boolean;
  /** Background music. */
  music: boolean;
  /** Google Maps directions on each event. */
  directions: boolean;
  /** Dress code and colour palette. */
  dressCode: boolean;
  /** The couple's own welcome and thank-you messages (content.messages). */
  customMessages: boolean;
  /** An opening before the invitation (the card; on Luxe the 3D envelope). Essential opens straight onto the invitation. */
  opening: boolean;
  /** The 3D envelope opening ("advanced cinematic animations"). */
  cinematicEntrance: boolean;
  /** Personal guest links (?g=token) with names and seat limits. */
  personalLinks: boolean;
  /** The countdown ("Save the date") section. Every package; the couple may switch it off. */
  saveTheDate: boolean;
  /** The RSVP section and every reply button. Every package; the couple may switch it off. */
  rsvp: boolean;
};

const ESSENTIAL: Features = {
  story: false,
  gallery: false,
  music: false,
  directions: false,
  dressCode: false,
  customMessages: false,
  opening: false,
  cinematicEntrance: false,
  personalLinks: false,
  saveTheDate: true,
  rsvp: true,
};

const SIGNATURE: Features = {
  ...ESSENTIAL,
  story: true,
  gallery: true,
  music: true,
  directions: true,
  dressCode: true,
  customMessages: true,
  opening: true,
};

const LUXE: Features = {
  ...SIGNATURE,
  cinematicEntrance: true,
  personalLinks: true,
};

export const PACKAGE_FEATURES: Record<PackageSlug, Features> = {
  essential: ESSENTIAL,
  signature: SIGNATURE,
  luxe: LUXE,
};

export function featuresFor(pkg: PackageSlug): Features {
  return PACKAGE_FEATURES[pkg];
}

/** The package's features without the sections the couple switched off. */
export function visibleFeatures(
  pkg: PackageSlug,
  hidden: readonly HideableSection[] = [],
): Features {
  const features = { ...featuresFor(pkg) };
  for (const key of hidden) features[key] = false;
  return features;
}

/**
 * Gallery photos each package shows (and lets the couple upload): none on
 * Essential, 4 on Signature, unlimited on Luxe (the schema keeps a technical
 * ceiling). The editor refuses uploads past it and the guest page never shows
 * more, even if older content holds extra photos.
 */
export const GALLERY_LIMIT: Record<PackageSlug, number> = {
  essential: 0,
  signature: 4,
  luxe: Number.POSITIVE_INFINITY,
};
