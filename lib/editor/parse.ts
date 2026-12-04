import { z } from "zod";
import { normalizePhone } from "@/lib/phone";
import type { PackageSlug } from "@/lib/invitation/schema";
import { isTemplateSlug, templateAllowed, TEMPLATES } from "@/lib/invitation/templates";
import { colourName, COLOUR_CODE_MAX, themeFromColourCode } from "@/lib/invitation/theme";
import type { SectionKey } from "./sections";

/**
 * Turns one section's form into a change to the draft (and, for replies, to
 * the invitation's columns). Pure, so it can be tested without a database.
 *
 * Times are entered as local times in Lagos (UTC+1, no daylight saving) and
 * stored as ISO date-times with the offset.
 */
export const OFFSET = "+01:00";

export type Fields = Record<string, string>;

export type SectionChange = {
  /** Keys to set on draft_content (undefined removes the key). */
  draft: Record<string, unknown>;
  /** Invitation columns to update. */
  columns?: { rsvp_deadline?: string | null; shared_seat_cap?: number; template?: string };
};

export type ParseResult =
  | { ok: true; change: SectionChange }
  | { ok: false; fields: Record<string, string>; error?: string };

const req = (label: string, max: number) =>
  z.string().trim().min(1, `Enter ${label}`).max(max, `Use at most ${max} characters`);
const opt = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use at most ${max} characters`)
    .transform((v) => v || undefined);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date");
const time = z.string().regex(/^\d{2}:\d{2}$/, "Choose a time");
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Choose a colour");

export const at = (d: string, t: string) => `${d}T${t}:00${OFFSET}`;

/** "2027-02-20T08:00:00+01:00" → { day: "2027-02-20", time: "08:00" } in Lagos time. */
export function splitLocal(iso: unknown): { day: string; time: string } {
  if (typeof iso !== "string" || Number.isNaN(Date.parse(iso))) return { day: "", time: "" };
  const local = new Date(Date.parse(iso) + 60 * 60 * 1000).toISOString();
  return { day: local.slice(0, 10), time: local.slice(11, 16) };
}

/** Indexes present for a repeated group, e.g. events.0.label, events.3.label → [0, 3]. */
function indexes(fields: Fields, prefix: string): number[] {
  const seen = new Set<number>();
  for (const key of Object.keys(fields)) {
    const m = key.match(new RegExp(`^${prefix}\\.(\\d+)\\.`));
    if (m) seen.add(Number(m[1]));
  }
  return [...seen].sort((a, b) => a - b);
}

function errorsOf(error: z.ZodError, prefix = ""): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = prefix + issue.path.join(".");
    out[key] ??= issue.message;
  }
  return out;
}

const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

export function parseSection(
  key: SectionKey,
  f: Fields,
  ctx: { package: PackageSlug; draft: Record<string, unknown> },
): ParseResult {
  const get = (k: string) => f[k] ?? "";

  switch (key) {
    case "couple": {
      const r = z
        .object({
          first: req("the first name", 40),
          second: req("the second name", 40),
          monogram: opt(12),
          bride: opt(120),
          groom: opt(120),
          requestLine: req("the invitation line", 200),
        })
        .safeParse({
          first: get("first"),
          second: get("second"),
          monogram: get("monogram"),
          bride: get("bride"),
          groom: get("groom"),
          requestLine: get("requestLine"),
        });
      if (!r.success) return { ok: false, fields: errorsOf(r.error) };
      const v = r.data;
      return {
        ok: true,
        change: {
          draft: {
            couple: {
              first: v.first,
              second: v.second,
              ...(v.monogram ? { monogram: v.monogram } : {}),
            },
            families: {
              ...(v.bride ? { bride: v.bride } : {}),
              ...(v.groom ? { groom: v.groom } : {}),
            },
            requestLine: v.requestLine,
          },
        },
      };
    }

    case "date": {
      const r = z.object({ day, time, city: req("the city", 60), country: opt(60) }).safeParse({
        day: get("day"),
        time: get("time") || "12:00",
        city: get("city"),
        country: get("country"),
      });
      if (!r.success) return { ok: false, fields: errorsOf(r.error) };
      return {
        ok: true,
        change: {
          draft: {
            date: at(r.data.day, r.data.time),
            timeZone: "Africa/Lagos",
            city: r.data.city,
            country: r.data.country,
          },
        },
      };
    }

    case "events": {
      const rows = indexes(f, "events");
      if (rows.length === 0) return { ok: false, fields: { events: "Add at least one event" } };
      if (rows.length > 10) return { ok: false, fields: { events: "Use at most 10 events" } };
      const fields: Record<string, string> = {};
      const events = rows.map((i, n) => {
        const p = `events.${i}.`;
        const r = z
          .object({
            label: req("a name, e.g. Church ceremony", 60),
            venue: req("the venue", 120),
            address: req("the address", 200),
            day,
            start: time,
            end: z.union([time, z.literal("")]),
          })
          .safeParse({
            label: get(p + "label"),
            venue: get(p + "venue"),
            address: get(p + "address"),
            day: get(p + "day"),
            start: get(p + "start"),
            end: get(p + "end"),
          });
        if (!r.success) {
          Object.assign(fields, errorsOf(r.error, `events.${n}.`));
          return null;
        }
        const v = r.data;
        if (v.end && v.end <= v.start) {
          fields[`events.${n}.end`] = "The end must be after the start";
          return null;
        }
        return {
          label: v.label,
          venue: v.venue,
          address: v.address,
          fullAddress: (get(p + "fullAddress").trim() || v.address).slice(0, 300),
          start: at(v.day, v.start),
          ...(v.end ? { end: at(v.day, v.end) } : {}),
        };
      });
      if (Object.keys(fields).length) return { ok: false, fields };
      events.sort((a, b) => Date.parse(a!.start) - Date.parse(b!.start));
      return { ok: true, change: { draft: { events } } };
    }

    case "rsvp": {
      const deadline = get("deadline");
      const cap = Number(get("seatCap"));
      const fields: Record<string, string> = {};
      if (deadline && !/^\d{4}-\d{2}-\d{2}$/.test(deadline)) fields.deadline = "Choose a date";
      if (!Number.isInteger(cap) || cap < 1 || cap > 10) fields.seatCap = "Choose 1 to 10 seats";
      if (Object.keys(fields).length) return { ok: false, fields };
      return {
        ok: true,
        change: {
          draft: {},
          columns: {
            rsvp_deadline: deadline ? `${deadline}T23:59:59${OFFSET}` : null,
            shared_seat_cap: cap,
          },
        },
      };
    }

    case "story": {
      const intro = opt(300).safeParse(get("intro"));
      if (!intro.success) return { ok: false, fields: errorsOf(intro.error, "intro") };
      const previous = Array.isArray(obj(ctx.draft.story).chapters)
        ? (obj(ctx.draft.story).chapters as Record<string, unknown>[])
        : [];
      const fields: Record<string, string> = {};
      const chapters = indexes(f, "chapters").map((i, n) => {
        const p = `chapters.${i}.`;
        const paragraphs = get(p + "text")
          .split(/\n\s*\n/)
          .map((s) => s.trim())
          .filter(Boolean);
        const r = z
          .object({
            label: req("a label, e.g. 2019", 60),
            title: req("a title", 80),
            paragraphs: z.array(z.string().max(2000)).min(1, "Write a few lines").max(8),
          })
          .safeParse({ label: get(p + "label"), title: get(p + "title"), paragraphs });
        if (!r.success) {
          Object.assign(fields, errorsOf(r.error, `chapters.${n}.`));
          return null;
        }
        // keep a chapter's photo (chosen in Photos) when the text changes
        const photo = get(p + "photo") || (previous[n]?.photo as string | undefined);
        return { ...r.data, ...(photo ? { photo } : {}) };
      });
      if (chapters.length > 12)
        return { ok: false, fields: { chapters: "Use at most 12 chapters" } };
      if (Object.keys(fields).length) return { ok: false, fields };
      return { ok: true, change: { draft: { story: { intro: intro.data, chapters } } } };
    }

    case "dressCode": {
      const r = z
        .object({
          eyebrow: opt(40),
          title: req("a title, e.g. Black tie", 60),
          intro: opt(1000),
          guide: opt(1000),
        })
        .safeParse({
          eyebrow: get("eyebrow"),
          title: get("title"),
          intro: get("intro"),
          guide: get("guide"),
        });
      if (!r.success) return { ok: false, fields: errorsOf(r.error) };
      // the colour code: up to three colours, which also recolour the invitation
      const palette = indexes(f, "palette")
        .map((i) => get(`palette.${i}.color`).trim().toLowerCase())
        .filter((c) => /^#[0-9a-f]{6}$/.test(c))
        .slice(0, COLOUR_CODE_MAX)
        .map((color) => ({ name: colourName(color), color }));
      const current = obj(ctx.draft.theme) as { accent?: string; metal?: string };
      const theme = palette.length
        ? themeFromColourCode(
            palette.map((c) => c.color),
            current,
          )
        : undefined;
      return {
        ok: true,
        change: {
          draft: palette.length
            ? { dressCode: { ...r.data, palette }, theme }
            : { dressCode: { ...r.data, palette } },
        },
      };
    }

    case "messages": {
      const r = z
        .object({ welcome: opt(80), thankYou: opt(300) })
        .safeParse({ welcome: get("welcome"), thankYou: get("thankYou") });
      if (!r.success) return { ok: false, fields: errorsOf(r.error) };
      const messages = Object.fromEntries(Object.entries(r.data).filter(([, v]) => v));
      return {
        ok: true,
        change: { draft: { messages: Object.keys(messages).length ? messages : undefined } },
      };
    }

    case "contact": {
      const raw = get("whatsapp").trim();
      if (!raw) return { ok: true, change: { draft: { contact: undefined } } };
      const phone = normalizePhone(raw);
      if (!phone)
        return { ok: false, fields: { whatsapp: "Enter a phone number, e.g. 0803 123 4567" } };
      return { ok: true, change: { draft: { contact: { whatsapp: phone } } } };
    }

    case "photos":
    case "gallery":
    case "music":
      // saved as each file is uploaded (features/editor/media-actions.ts)
      return { ok: false, fields: {}, error: "Photos and music save as you upload them." };

    case "design": {
      const template = get("template");
      if (!isTemplateSlug(template)) return { ok: false, fields: { template: "Choose a design" } };
      if (!templateAllowed(TEMPLATES[template], ctx.package)) {
        return { ok: false, fields: { template: "That design needs a higher package" } };
      }
      const accent = get("accent");
      const metal = get("metal");
      const theme: { accent?: string; metal?: string } = {};
      if (accent) {
        if (!hex.safeParse(accent).success)
          return { ok: false, fields: { accent: "Choose a colour" } };
        theme.accent = accent.toLowerCase();
      }
      if (metal) {
        if (!hex.safeParse(metal).success)
          return { ok: false, fields: { metal: "Choose a colour" } };
        theme.metal = metal.toLowerCase();
      }
      // any colour on every package; the guest page keeps text readable (themeStyle)
      const custom = Object.keys(theme).length > 0;
      return {
        ok: true,
        change: { draft: { theme: custom ? theme : undefined }, columns: { template } },
      };
    }
  }
}

/** Apply a change to the draft: set keys, remove the ones set to undefined. */
export function applyChange(
  draft: Record<string, unknown>,
  change: SectionChange,
): Record<string, unknown> {
  const next = { ...draft };
  for (const [k, v] of Object.entries(change.draft)) {
    if (v === undefined) delete next[k];
    else next[k] = v;
  }
  return next;
}
