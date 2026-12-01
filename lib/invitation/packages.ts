import type { PackageSlug } from "./schema";

/**
 * What each package unlocks on the guest invitation. Mirrors the pricing on
 * the landing page (lib/marketing content). Sections a package does not
 * include are not rendered, not listed in the menu and have no URL.
 */
export type Features = {
  /** "Our Love Story" section. */
  story: boolean;
  /** Photo gallery section. */
  gallery: boolean;
  /** Background music. */
  music: boolean;
  /** Personal guest links (?g=token) with names and seat limits. */
  personalLinks: boolean;
  /** The 3D envelope entrance ("advanced cinematic animations"). */
  cinematicEntrance: boolean;
};

export const PACKAGE_FEATURES: Record<PackageSlug, Features> = {
  essential: {
    story: false,
    gallery: false,
    music: false,
    personalLinks: false,
    cinematicEntrance: false,
  },
  signature: {
    story: true,
    gallery: true,
    music: true,
    personalLinks: false,
    cinematicEntrance: false,
  },
  luxe: {
    story: true,
    gallery: true,
    music: true,
    personalLinks: true,
    cinematicEntrance: true,
  },
};

export function featuresFor(pkg: PackageSlug): Features {
  return PACKAGE_FEATURES[pkg];
}
