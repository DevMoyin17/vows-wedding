import type { InvitationView } from "./view";

/**
 * Build an iCalendar (.ics) file with one entry per wedding event.
 * Pure: returns the file text; the browser download lives in the component.
 */
export function buildIcs(view: InvitationView, now: Date = new Date()): string {
  const stamp = toIcsUtc(now.toISOString());
  const palette = view.content.dressCode?.palette.map((c) => c.name) ?? [];

  const events = view.events.map((event, index) => {
    const description = [
      `${event.time}.`,
      palette.length ? `Dress code: ${palette.join(" & ")}.` : "",
    ]
      .filter(Boolean)
      .join(" ");

    return [
      "BEGIN:VEVENT",
      `UID:vows-${view.slug}-${index + 1}@vows`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${toIcsUtc(event.start)}`,
      `DTEND:${toIcsUtc(event.end ?? event.start)}`,
      fold(`SUMMARY:${escapeText(`${view.couple.names} — ${event.label}`)}`),
      fold(`LOCATION:${escapeText(event.fullAddress)}`),
      fold(`DESCRIPTION:${escapeText(description)}`),
      "END:VEVENT",
    ].join("\r\n");
  });

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//VOWS//Invitation//EN",
    "CALSCALE:GREGORIAN",
    fold(`X-WR-CALNAME:${escapeText(`${view.couple.names} — Wedding`)}`),
    ...events,
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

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
