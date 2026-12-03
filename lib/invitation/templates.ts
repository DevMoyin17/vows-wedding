import type { PackageSlug } from "./schema";
import { screen } from "./screens";

/**
 * The designs. A template is only the look; the package decides the features
 * (packages.ts) and which templates may be used: each template has a minimum
 * package, and Luxe may use every template.
 *
 *   Essential  Modern Royalty, Garden Romance
 *   Signature  + Heirloom Lace, Watercolour Coast, Terracotta & Gold
 *   Luxe       + Velvet Vows, Midnight Editorial
 *
 * Six come from Figma ("Moyin's Design", page 04 — Templates); Terracotta &
 * Gold was built first from the couple's reference image. The database
 * `templates` table holds the same slugs, minimum packages and whether each
 * is on sale; this file holds what the code needs to draw them.
 *
 * Openings follow the package, not the template: Essential has none (the
 * link lands on the invitation), Signature opens with the card (gatefold),
 * Luxe with the 3D envelope in the template's envelope theme
 * (features/guest/three/envelope/themes.ts).
 */
export const TEMPLATE_SLUGS = [
  "royalty",
  "garden",
  "lace",
  "coast",
  "terracotta",
  "velvet",
  "midnight",
] as const;
export type TemplateSlug = (typeof TEMPLATE_SLUGS)[number];

export type Template = {
  slug: TemplateSlug;
  /** The design's name, shown to couples (the database copy wins in galleries). */
  name: string;
  /** The lowest package that may use this template. Mirrors the database. */
  minPackage: PackageSlug;
  /** Class on the invitation root that scopes the template's CSS. */
  pageClass: string;
  /** Key into the 3D envelope themes (Luxe opening). */
  envelopeTheme: string;
  /** Colours for the generated link-preview image (WhatsApp, social). */
  preview: { background: string; paper: string; ink: string; accent: string; gold: string };
  /**
   * Real phone screens of the demo (scripts/capture-screens.mjs), for galleries:
   * the opening as each package shows it (Luxe: this design's 3D envelope;
   * Signature: the animated card; Essential has none), the invitation card and
   * the save-the-date page.
   */
  screens: TemplateScreens;
};

export type TemplateScreens = { luxe: string; signature: string; card: string; date: string };

const screens = (slug: string): TemplateScreens => ({
  luxe: screen(`template-${slug}-luxe`),
  signature: screen(`template-${slug}-signature`),
  card: screen(`template-${slug}-card`),
  date: screen(`template-${slug}-date`),
});

/** The two screens a gallery shows for a design under a package. */
export function galleryScreens(t: { screens: TemplateScreens }, pkg: PackageSlug | null) {
  if (pkg === "essential") return [t.screens.card, t.screens.date] as const;
  if (pkg === "signature") return [t.screens.signature, t.screens.card] as const;
  return [t.screens.luxe, t.screens.card] as const;
}

export const TEMPLATES: Record<TemplateSlug, Template> = {
  royalty: {
    slug: "royalty",
    name: "Modern Royalty",
    minPackage: "essential",
    pageClass: "invitation-royalty",
    envelopeTheme: "modern-royalty",
    preview: {
      background: "#eeeeee",
      paper: "#fcfcfc",
      ink: "#1c1c1c",
      accent: "#7a5f1e",
      gold: "#b8933a",
    },
    screens: screens("royalty"),
  },
  garden: {
    slug: "garden",
    name: "Garden Romance",
    minPackage: "essential",
    pageClass: "invitation-garden",
    envelopeTheme: "garden-romance",
    preview: {
      background: "#e5e9de",
      paper: "#fcfcfa",
      ink: "#2b3125",
      accent: "#7e4f46",
      gold: "#b9877a",
    },
    screens: screens("garden"),
  },
  lace: {
    slug: "lace",
    name: "Heirloom Lace",
    minPackage: "signature",
    pageClass: "invitation-lace",
    envelopeTheme: "heirloom-lace",
    preview: {
      background: "#f5ebeb",
      paper: "#fffefd",
      ink: "#1c1c1c",
      accent: "#7e4f46",
      gold: "#b8933a",
    },
    screens: screens("lace"),
  },
  coast: {
    slug: "coast",
    name: "Watercolour Coast",
    minPackage: "signature",
    pageClass: "invitation-coast",
    envelopeTheme: "watercolour-coast",
    preview: {
      background: "#e6eff0",
      paper: "#ffffff",
      ink: "#24393b",
      accent: "#3e6669",
      gold: "#9ea6ac",
    },
    screens: screens("coast"),
  },
  terracotta: {
    slug: "terracotta",
    name: "Terracotta & Gold",
    minPackage: "signature",
    pageClass: "invitation-terracotta",
    envelopeTheme: "terracotta-suede",
    preview: {
      background: "#f6efe4",
      paper: "#fcf8f1",
      ink: "#3b2a20",
      accent: "#a9542b",
      gold: "#b8935a",
    },
    screens: screens("terracotta"),
  },
  velvet: {
    slug: "velvet",
    name: "Velvet Vows",
    minPackage: "luxe",
    pageClass: "invitation-velvet",
    envelopeTheme: "velvet-vows",
    preview: {
      background: "#2a0b14",
      paper: "#f8efe0",
      ink: "#3a0f1c",
      accent: "#6b1a29",
      gold: "#c9a04e",
    },
    screens: screens("velvet"),
  },
  midnight: {
    slug: "midnight",
    name: "Midnight Editorial",
    minPackage: "luxe",
    pageClass: "invitation-midnight",
    envelopeTheme: "midnight-editorial",
    preview: {
      background: "#0d1428",
      paper: "#ffffff",
      ink: "#18213a",
      accent: "#18213a",
      gold: "#b8933a",
    },
    screens: screens("midnight"),
  },
};

export function isTemplateSlug(value: string): value is TemplateSlug {
  return (TEMPLATE_SLUGS as readonly string[]).includes(value);
}

/** The template for a slug from the database, or null when the code does not know it. */
export function templateFor(slug: string): Template | null {
  return isTemplateSlug(slug) ? TEMPLATES[slug] : null;
}

const RANK: Record<PackageSlug, number> = { essential: 0, signature: 1, luxe: 2 };

/** May a package use a template? Luxe may use every template. */
export function templateAllowed(template: Template, pkg: PackageSlug): boolean {
  return RANK[pkg] >= RANK[template.minPackage];
}

/** The templates a package may use, in gallery order. */
export function templatesFor(pkg: PackageSlug): Template[] {
  return TEMPLATE_SLUGS.map((s) => TEMPLATES[s]).filter((t) => templateAllowed(t, pkg));
}
