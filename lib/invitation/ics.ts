import { dressPalette } from "./theme";
import type { InvitationView } from "./view";

/**
 * Calendar entries for an invitation: an iCalendar (.ics) file, served by
 * /i/<slug>/event.ics for Apple Calendar and anything else that reads .ics,
 * and prefilled "add event" links for Google, Outlook and Yahoo. Pure.
 *
 * `event` picks one ceremony (its index in view.events); without it the file
 * holds every ceremony and the web links cover the whole day.
 */

export type CalendarEntry = {
  title: string;
  /** ISO date-times */
  start: string;
  end: string;
  location: string;
  details: string;
};

function dressLine(view: InvitationView): string {
  if (!view.features.dressCode || !view.content.dressCode) return "";
  const names = dressPalette(
    view.template.slug,
    view.content.theme,
    view.content.dressCode.palette,
  ).map((c) => c.name);
  return names.length ? `Dress code: ${view.content.dressCode.title} (${names.join(", ")}).` : "";
}

function eventTitle(view: InvitationView, label: string): string {
  return `${label}: ${view.couple.names}`;
}

/** One ceremony, or (no index) the whole day, as a single calendar entry. */
export function calendarEntry(view: InvitationView, event?: number): CalendarEntry {
  const one = event !== undefined ? view.events[event] : undefined;
  if (one) {
    return {
      title: eventTitle(view, one.label),
      start: one.start,
      end: one.end ?? one.start,
      location: one.fullAddress,
      details: [`${one.label} at ${one.venue}, ${one.time}.`, dressLine(view)]
        .filter(Boolean)
        .join("\n"),
    };
  }
  const first = view.events[0]!;
  const last = view.events.reduce((a, b) =>
    Date.parse(b.end ?? b.start) > Date.parse(a.end ?? a.start) ? b : a,
  );
  return {
    title: `${view.couple.names}'s wedding`,
    start: first.start,
    end: last.end ?? last.start,
    location: first.fullAddress,
    details: [
      ...view.events.map((e) => `${e.time}: ${e.label} at ${e.venue}, ${e.address}`),
      dressLine(view),
    ]
      .filter(Boolean)
      .join("\n"),
  };
}

/** Build the .ics text: every ceremony, or just one. */
export function buildIcs(
  view: InvitationView,
  now: Date = new Date(),
  options: { event?: number } = {},
): string {
  const stamp = toIcsUtc(now.toISOString());
  const indexes =
    options.event !== undefined && view.events[options.event]
      ? [options.event]
      : view.events.map((_, i) => i);

  const events = indexes.map((index) => {
    const entry = calendarEntry(view, index);
    return [
      "BEGIN:VEVENT",
      `UID:vows-${view.slug}-${index + 1}@vows`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${toIcsUtc(entry.start)}`,
      `DTEND:${toIcsUtc(entry.end)}`,
      fold(`SUMMARY:${escapeText(entry.title)}`),
      fold(`LOCATION:${escapeText(entry.location)}`),
      fold(`DESCRIPTION:${escapeText(entry.details)}`),
      "END:VEVENT",
    ].join("\r\n");
  });

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//VOWS//Invitation//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    fold(`X-WR-CALNAME:${escapeText(`${view.couple.names}'s wedding`)}`),
    ...events,
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

/* ------------------------------------------------------------ web links -- */

export type CalendarProvider = "google" | "outlook" | "office365" | "yahoo";

/** "add event" pages that open with the entry filled in. */
export function calendarLink(provider: CalendarProvider, entry: CalendarEntry): string {
  switch (provider) {
    case "google": {
      const q = new URLSearchParams({
        action: "TEMPLATE",
        text: entry.title,
        dates: `${toIcsUtc(entry.start)}/${toIcsUtc(entry.end)}`,
        details: entry.details,
        location: entry.location,
      });
      return `https://calendar.google.com/calendar/render?${q}`;
    }
    case "outlook":
    case "office365": {
      const host = provider === "outlook" ? "outlook.live.com" : "outlook.office.com";
      const q = new URLSearchParams({
        path: "/calendar/action/compose",
        rru: "addevent",
        subject: entry.title,
        startdt: new Date(entry.start).toISOString(),
        enddt: new Date(entry.end).toISOString(),
        body: entry.details,
        location: entry.location,
      });
      return `https://${host}/calendar/0/action/compose?${q}`;
    }
    case "yahoo": {
      const q = new URLSearchParams({
        v: "60",
        title: entry.title,
        st: toIcsUtc(entry.start),
        et: toIcsUtc(entry.end),
        desc: entry.details,
        in_loc: entry.location,
      });
      return `https://calendar.yahoo.com/?${q}`;
    }
  }
}

/* ---------------------------------------------------------------- format -- */

/** RFC 5545 §3.3.11: escape backslash, semicolon, comma and newlines in TEXT values. */
export function escapeText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

/** RFC 5545 §3.1: lines longer than 75 octets are folded with CRLF + space. */
export function fold(line: string): string {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;

  const out: string[] = [];
  let current = "";
  let size = 0;
  for (const char of line) {
    const charSize = new TextEncoder().encode(char).length;
    const limit = out.length === 0 ? 75 : 74; // continuation lines start with a space
    if (size + charSize > limit) {
      out.push(current);
      current = "";
      size = 0;
    }
    current += char;
    size += charSize;
  }
  out.push(current);
  return out.join("\r\n ");
}

function toIcsUtc(iso: string): string {
  return new Date(iso)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}
