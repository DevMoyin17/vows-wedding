import { z } from "zod";

/** Sections a couple may switch off (the couple's card, details and closing always show). */
export const HIDEABLE_SECTIONS = [
  "saveTheDate",
  "story",
  "gallery",
  "dressCode",
  "music",
  "rsvp",
] as const;
export type HideableSection = (typeof HIDEABLE_SECTIONS)[number];

/**
 * The content of one invitation, stored in `invitations.content` (jsonb).
 *
 * This is the single source of truth for what an invitation can contain. The
 * admin editor (phase 2) validates against it before saving, and the guest app
 * validates again before rendering, so a malformed row can never crash a page.
 *
 * Derived text (formatted dates, event times, monogram) is NOT stored: it is
 * computed in `view.ts` so there is only one date to edit.
 */

const text = (max: number) => z.string().trim().min(1).max(max);
const optionalText = (max: number) => z.string().trim().max(max).optional();

/** ISO 8601 date-time with an explicit UTC offset, e.g. 2027-02-20T08:00:00+01:00 */
const isoDateTime = z.iso.datetime({ offset: true });

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a 6-digit hex colour like #e7b4b8");

/** A key into `photos`, e.g. "hero". Checked against `photos` below. */
const photoKey = z.string().regex(/^[a-zA-Z][a-zA-Z0-9]*$/, "Photo keys are camelCase words");

export const photoSchema = z.object({
  /** Path under /public (e.g. /assets/photos/x.jpg) or an absolute https URL. */
  src: z.string().refine((v) => v.startsWith("/") || v.startsWith("https://"), {
    message: "Use a /public path or an https URL",
  }),
  alt: optionalText(200),
});

export const coupleSchema = z.object({
  first: text(40),
  second: text(40),
  /** Shown on the seal and closing card. Defaults to "S & J". */
  monogram: optionalText(12),
});

export const familiesSchema = z.object({
  bride: optionalText(120),
  groom: optionalText(120),
});

export const storyChapterSchema = z.object({
  label: text(60),
  title: text(80),
  paragraphs: z.array(text(2000)).min(1).max(8),
  photo: photoKey.optional(),
});

export const eventSchema = z
  .object({
    label: text(60),
    venue: text(120),
    /** Short address shown on the card. */
    address: text(200),
    /** Full address used for maps and calendar entries. */
    fullAddress: text(300),
    start: isoDateTime,
    end: isoDateTime.optional(),
  })
  .refine((e) => !e.end || Date.parse(e.end) > Date.parse(e.start), {
    message: "An event must end after it starts",
    path: ["end"],
  });

export const dressCodeSchema = z.object({
  eyebrow: optionalText(40),
  title: text(60),
  intro: optionalText(1000),
  guide: optionalText(1000),
  palette: z
    .array(z.object({ name: text(40), color: hexColor }))
    .max(6)
    .default([]),
});

export const galleryItemSchema = z.object({
  photo: photoKey,
  caption: optionalText(80),
  alt: optionalText(200),
});

export const invitationContentSchema = z
  .object({
    couple: coupleSchema,
    families: familiesSchema.default({}),
    /** The main moment of the day; drives the countdown and every formatted date. */
    date: isoDateTime,
    /** IANA time zone used to format dates for guests. */
    timeZone: z.string().default("Africa/Lagos"),
    city: text(60),
    country: optionalText(60),
    requestLine: text(200).default(
      "request the honour of your presence at the marriage of their children",
    ),
    photos: z.record(photoKey, photoSchema).default({}),
    /** Portrait on the invitation card. */
    heroPhoto: photoKey.optional(),
    /** Portrait in the save-the-date section. */
    saveTheDatePhoto: photoKey.optional(),
    story: z
      .object({
        intro: optionalText(300),
        chapters: z.array(storyChapterSchema).max(12).default([]),
      })
      .optional(),
    events: z.array(eventSchema).min(1).max(10),
    dressCode: dressCodeSchema.optional(),
    // Luxe galleries are unlimited for couples; 300 is only a safety ceiling
    gallery: z.array(galleryItemSchema).max(300).default([]),
    music: z
      .object({
        label: text(40),
        src: z.string().min(1),
        /** a song from the library (Audius): the artist and where to find them */
        credit: z
          .object({ artist: text(80), url: z.string().url().max(300), source: z.literal("Audius") })
          .optional(),
      })
      .optional(),
    /** A Spotify, Apple Music or YouTube link: guests get that service's player ("Our song"). */
    songLink: z.string().url().max(400).optional(),
    /** The couple's own wording (Signature and Luxe); defaults are used otherwise. */
    messages: z
      .object({
        /** Under the names on the opening page, e.g. "An invitation awaits you". */
        welcome: optionalText(80),
        /** The closing card's thank-you note. */
        thankYou: optionalText(300),
      })
      .optional(),
    /** Sections the couple switched off: not shown, not in the menu, no buttons to them. */
    hidden: z.array(z.enum(HIDEABLE_SECTIONS)).max(HIDEABLE_SECTIONS.length).optional(),
    /**
     * The couple's colours on top of the template: the accent (headings,
     * buttons, rules) and the metal (foil, seal, fine lines). Any colour on
     * every package; the guest page shades them where text would be unreadable.
     */
    theme: z
      .object({
        accent: hexColor.optional(),
        metal: hexColor.optional(),
      })
      .optional(),
    contact: z
      .object({
        /** E.164 number the guest can message, e.g. +2349035517399. */
        whatsapp: z.string().regex(/^\+[1-9]\d{7,14}$/, "Use international format, e.g. +234…"),
      })
      .optional(),
  })
  .superRefine((content, ctx) => {
    const known = new Set(Object.keys(content.photos));
    const check = (key: string | undefined, path: (string | number)[]) => {
      if (key && !known.has(key)) {
        ctx.addIssue({ code: "custom", message: `Unknown photo "${key}"`, path });
      }
    };
    check(content.heroPhoto, ["heroPhoto"]);
    check(content.saveTheDatePhoto, ["saveTheDatePhoto"]);
    content.story?.chapters.forEach((c, i) => check(c.photo, ["story", "chapters", i, "photo"]));
    content.gallery.forEach((g, i) => check(g.photo, ["gallery", i, "photo"]));

    try {
      new Intl.DateTimeFormat("en-GB", { timeZone: content.timeZone });
    } catch {
      ctx.addIssue({ code: "custom", message: "Unknown time zone", path: ["timeZone"] });
    }
  });

export type InvitationContent = z.infer<typeof invitationContentSchema>;
export type InvitationContentInput = z.input<typeof invitationContentSchema>;
export type Photo = z.infer<typeof photoSchema>;
export type InvitationEvent = z.infer<typeof eventSchema>;
export type StoryChapter = z.infer<typeof storyChapterSchema>;

// ---------------------------------------------------------------------------
// The record returned by the get_invitation RPC
// ---------------------------------------------------------------------------

export const PACKAGES = ["essential", "signature", "luxe"] as const;
export type PackageSlug = (typeof PACKAGES)[number];

export const invitationRecordSchema = z.object({
  slug: z.string(),
  template: z.string(),
  package: z.enum(PACKAGES),
  content: z.unknown(),
  rsvpDeadline: z.string().nullable(),
  sharedSeatCap: z.number().int().min(1),
  updatedAt: z.string(),
});

export type InvitationRecord = z.infer<typeof invitationRecordSchema>;
