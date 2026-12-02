import type { TemplateSlug } from "@/lib/invitation/templates";

/**
 * Section headings in each template's own voice, from the Figma frames
 * (04 — Templates). Terracotta and Velvet keep the original wording.
 */
type Heading = { kicker: string; title: string };

export type TemplateHeadings = {
  story: Heading;
  gallery: Heading;
  /** A titled reply heading; without it the "RS VP" mark is shown. */
  rsvp?: { title: string };
};

const ORIGINAL: TemplateHeadings = {
  story: { kicker: "Letters from", title: "Our Love Story" },
  gallery: { kicker: "Moments", title: "Our Gallery" },
};

export const HEADINGS: Record<TemplateSlug, TemplateHeadings> = {
  royalty: {
    story: { kicker: "How we met", title: "Our story" },
    gallery: { kicker: "Moments", title: "Our gallery" },
    rsvp: { title: "Will you join us?" },
  },
  garden: {
    story: { kicker: "How we met", title: "Our story" },
    gallery: { kicker: "Photos", title: "Little moments" },
    rsvp: { title: "Will you join us?" },
  },
  lace: {
    story: { kicker: "Letters from", title: "Our story" },
    gallery: { kicker: "Keepsakes", title: "Photographs" },
  },
  coast: {
    story: { kicker: "The route so far", title: "Our story" },
    gallery: { kicker: "Postcards", title: "Wish you’d seen this" },
    rsvp: { title: "Send us a postcard" },
  },
  midnight: {
    story: { kicker: "The feature", title: "How they met" },
    gallery: { kicker: "The gallery", title: "Contact sheet" },
    rsvp: { title: "Your reply" },
  },
  terracotta: ORIGINAL,
  velvet: ORIGINAL,
};

export function headingsFor(slug: string): TemplateHeadings {
  return HEADINGS[slug as TemplateSlug] ?? ORIGINAL;
}
