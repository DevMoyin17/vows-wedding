import type { PackageSlug } from "./schema";

/**
 * The designs. A template is only the look; the package decides the features
 * (packages.ts) and which templates may be used: each template has a minimum
 * package (Essential: 2 templates, Signature: 4, Luxe: all).
 *
 * The database `templates` table holds the same slugs with their minimum
 * package and whether they are on sale; this file holds what the code needs to
 * draw them. Every template supports both openings: the gatefold card
 * (Essential, Signature) and the 3D envelope (Luxe).
 */
export const TEMPLATE_SLUGS = ["ivory", "terracotta", "velvet"] as const;
export type TemplateSlug = (typeof TEMPLATE_SLUGS)[number];

export type Template = {
  slug: TemplateSlug;
  /** Internal design name, for the team; couples see the package names. */
  name: string;
  /** The lowest package that may use this template. Mirrors the database. */
  minPackage: PackageSlug;
  /** Class on the invitation root that scopes the template's CSS. */
  pageClass: string;
  /** Key into the 3D envelope themes (Luxe opening). */
  envelopeTheme: string;
  /** Colours for the generated link-preview image (WhatsApp, social). */
  preview: { background: string; paper: string; ink: string; accent: string; gold: string };
};

export const TEMPLATES: Record<TemplateSlug, Template> = {
  ivory: {
    slug: "ivory",
    name: "Ivory & Ink",
    minPackage: "essential",
    pageClass: "invitation-ivory",
    // no ivory envelope yet: the velvet one until the design gets its own
    envelopeTheme: "velvet-vows",
    preview: {
      background: "#f3f0e8",
      paper: "#fdfbf6",
      ink: "#1d1c1a",
      accent: "#1d1c1a",
      gold: "#8a9a82",
    },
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
  },
  velvet: {
    slug: "velvet",
    name: "Velvet & Gold",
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
