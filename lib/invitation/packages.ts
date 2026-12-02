import type { PackageSlug } from "./schema";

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
