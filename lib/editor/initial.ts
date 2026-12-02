import { splitLocal } from "./parse";

/** The values a section form starts with, read from the draft. Pure. */

type Draft = Record<string, unknown>;
const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
const str = (v: unknown) => (typeof v === "string" ? v : "");
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

export const DEFAULT_REQUEST_LINE =
  "request the honour of your presence at the marriage of their children";

export function coupleValues(d: Draft) {
  const couple = obj(d.couple);
  const families = obj(d.families);
  return {
    first: str(couple.first),
    second: str(couple.second),
    monogram: str(couple.monogram),
    bride: str(families.bride),
    groom: str(families.groom),
    requestLine: str(d.requestLine) || DEFAULT_REQUEST_LINE,
  };
}

export function dateValues(d: Draft) {
  const { day, time } = splitLocal(d.date);
  return { day, time, city: str(d.city), country: str(d.country) };
}

export function eventValues(d: Draft) {
  return arr(d.events).map((raw) => {
    const e = obj(raw);
    const start = splitLocal(e.start);
    const end = splitLocal(e.end);
    return {
      label: str(e.label),
      venue: str(e.venue),
      address: str(e.address),
      fullAddress: str(e.fullAddress) === str(e.address) ? "" : str(e.fullAddress),
      day: start.day,
      start: start.time,
      end: end.time,
    };
  });
}

export function rsvpValues(deadline: string | null, seatCap: number) {
  return { deadline: splitLocal(deadline).day, seatCap };
}

export function storyValues(d: Draft) {
  const story = obj(d.story);
  return {
    intro: str(story.intro),
    chapters: arr(story.chapters).map((raw) => {
      const c = obj(raw);
      return {
        label: str(c.label),
        title: str(c.title),
        text: arr(c.paragraphs).map(str).join("\n\n"),
        photo: str(c.photo),
      };
    }),
  };
}

export function dressCodeValues(d: Draft) {
  const dc = obj(d.dressCode);
  return {
    eyebrow: str(dc.eyebrow),
    title: str(dc.title),
    intro: str(dc.intro),
    guide: str(dc.guide),
    palette: arr(dc.palette).map((raw) => ({
      name: str(obj(raw).name),
      color: str(obj(raw).color),
    })),
  };
}

export function messageValues(d: Draft) {
  const m = obj(d.messages);
  return { welcome: str(m.welcome), thankYou: str(m.thankYou) };
}

export function contactValues(d: Draft) {
  return { whatsapp: str(obj(d.contact).whatsapp) };
}

export function themeValues(d: Draft) {
  const t = obj(d.theme);
  return { accent: str(t.accent), metal: str(t.metal) };
}
