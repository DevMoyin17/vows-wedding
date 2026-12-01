/**
 * Invitation templates. A template is design configuration, not a copy of the
 * code: the scenes are shared, and the template picks the CSS scope class for
 * the page and the material theme for the 3D envelope.
 */
export type Template = {
  slug: string;
  name: string;
  /** Class on the invitation root that scopes the template's CSS. */
  pageClass: string;
  /** Key into the 3D envelope themes (features/guest/three/envelope/themes). */
  envelopeTheme: string;
};

export const TEMPLATES = {
  emerald: {
    slug: "emerald",
    name: "Traditional Luxury",
    pageClass: "invitation-emerald",
    envelopeTheme: "heirloom-lace",
  },
  terracotta: {
    slug: "terracotta",
    name: "Terracotta & Gold",
    pageClass: "invitation-terracotta",
    envelopeTheme: "terracotta-suede",
  },
} as const satisfies Record<string, Template>;

export type TemplateSlug = keyof typeof TEMPLATES;

export const DEFAULT_TEMPLATE: TemplateSlug = "emerald";

/** Unknown template slugs fall back to the default instead of breaking the page. */
export function templateFor(slug: string): Template {
  return slug in TEMPLATES ? TEMPLATES[slug as TemplateSlug] : TEMPLATES[DEFAULT_TEMPLATE];
}
