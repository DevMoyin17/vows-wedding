import { featuresFor, type Features } from "@/lib/invitation/packages";
import type { HideableSection, PackageSlug } from "@/lib/invitation/schema";

/**
 * The sections a couple edits in the dashboard, in checklist order. A section
 * tied to a package feature is locked ("Upgrade to …") when the package does
 * not include it; the server refuses to save it too.
 */
export type SectionKey =
  | "couple"
  | "date"
  | "events"
  | "photos"
  | "rsvp"
  | "story"
  | "gallery"
  | "music"
  | "dressCode"
  | "messages"
  | "contact"
  | "design";

export type SectionDef = {
  key: SectionKey;
  title: string;
  blurb: string;
  /** The package feature this section needs; none = every package. */
  feature?: keyof Features;
  /** Needed before going live. */
  required: boolean;
};

export const SECTIONS: SectionDef[] = [
  {
    key: "couple",
    title: "Names & families",
    blurb: "Your names, your families and the line that invites your guests.",
    required: true,
  },
  {
    key: "date",
    title: "Date & city",
    blurb: "The wedding day that drives the countdown, and where it happens.",
    required: true,
  },
  {
    key: "events",
    title: "Programme",
    blurb: "Each ceremony and reception, with times and venues.",
    required: true,
  },
  {
    key: "photos",
    title: "Photos",
    blurb: "The portrait on your invitation card and the photo behind your countdown.",
    required: false,
  },
  {
    key: "rsvp",
    title: "Replies",
    blurb: "The last day guests can reply, and how many people one reply can bring.",
    required: false,
  },
  {
    key: "story",
    title: "Our love story",
    blurb: "Chapters of how you met, told your way.",
    feature: "story",
    required: false,
  },
  {
    key: "gallery",
    title: "Gallery",
    blurb: "Your favourite photographs, in a gallery guests can open full-screen.",
    feature: "gallery",
    required: false,
  },
  {
    key: "music",
    title: "Music",
    blurb: "Your song, playing softly as guests open the invitation.",
    feature: "music",
    required: false,
  },
  {
    key: "dressCode",
    title: "Dress code",
    blurb: "What to wear, with your colour palette.",
    feature: "dressCode",
    required: false,
  },
  {
    key: "messages",
    title: "Your words",
    blurb: "Your own welcome line and thank-you note.",
    feature: "customMessages",
    required: false,
  },
  {
    key: "contact",
    title: "Contact",
    blurb: "A WhatsApp number guests can message with questions.",
    required: false,
  },
  {
    key: "design",
    title: "Design",
    blurb: "Choose the design your guests see.",
    required: false,
  },
];

export const SECTION_KEYS = SECTIONS.map((s) => s.key);

export function sectionDef(key: string): SectionDef | null {
  return SECTIONS.find((s) => s.key === key) ?? null;
}

/** Can this package edit the section? */
export function sectionUnlocked(section: SectionDef, pkg: PackageSlug): boolean {
  return !section.feature || featuresFor(pkg)[section.feature];
}

/**
 * The next section a couple can actually open after `key`, in checklist order.
 * Locked sections are skipped so "Next" never lands on an upgrade notice.
 */
export function nextSectionAfter(key: SectionKey, pkg: PackageSlug): SectionDef | null {
  const at = SECTIONS.findIndex((section) => section.key === key);
  if (at < 0) return null;
  return SECTIONS.slice(at + 1).find((section) => sectionUnlocked(section, pkg)) ?? null;
}

/** The lowest package that unlocks a feature, for "Upgrade to …". */
export function packageFor(feature: keyof Features): PackageSlug {
  if (featuresFor("essential")[feature]) return "essential";
  if (featuresFor("signature")[feature]) return "signature";
  return "luxe";
}

type Draft = Record<string, unknown>;
const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
const filled = (v: unknown) => typeof v === "string" && v.trim().length > 0;

/** Has the couple filled this section in? (For the checklist; going live checks the full schema.) */
export function sectionDone(
  key: SectionKey,
  draft: Draft,
  extra: { rsvpDeadline: string | null },
): boolean {
  switch (key) {
    case "couple":
      return filled(obj(draft.couple).first) && filled(obj(draft.couple).second);
    case "date":
      return filled(draft.date) && filled(draft.city);
    case "events":
      return Array.isArray(draft.events) && draft.events.length > 0;
    case "photos":
      return filled(draft.heroPhoto);
    case "gallery":
      return Array.isArray(draft.gallery) && draft.gallery.length > 0;
    case "music":
      return filled(obj(draft.music).src);
    case "rsvp":
      return extra.rsvpDeadline !== null;
    case "story":
      return (
        Array.isArray(obj(draft.story).chapters) && (obj(draft.story).chapters as []).length > 0
      );
    case "dressCode":
      return filled(obj(draft.dressCode).title);
    case "messages":
      return filled(obj(draft.messages).welcome) || filled(obj(draft.messages).thankYou);
    case "contact":
      return filled(obj(draft.contact).whatsapp);
    case "design":
      return true;
  }
}

const HIDEABLE_BY_SECTION: Partial<Record<SectionKey, HideableSection>> = {
  date: "saveTheDate",
  story: "story",
  gallery: "gallery",
  dressCode: "dressCode",
  music: "music",
  rsvp: "rsvp",
};

/** The invitation section a couple can switch off from this editor section, if any. */
export function hideableSection(key: string): HideableSection | null {
  return HIDEABLE_BY_SECTION[key as SectionKey] ?? null;
}

/** What the switch calls the section on the invitation. */
export const HIDEABLE_LABELS: Record<HideableSection, string> = {
  saveTheDate: "the countdown",
  story: "your love story",
  gallery: "the gallery",
  dressCode: "the dress code",
  music: "your song",
  rsvp: "replies (the RSVP section and its buttons)",
};
