/**
 * Date text for invitations, always formatted in the invitation's own time
 * zone (not the guest's), so "8:00 AM" means 8 AM in Ibadan for everyone.
 */

function parts(iso: string, timeZone: string) {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  const out: Record<string, string> = {};
  for (const p of formatter.formatToParts(new Date(iso))) out[p.type] = p.value;
  return {
    weekday: out.weekday ?? "",
    day: out.day ?? "",
    month: out.month ?? "",
    year: out.year ?? "",
    hour: out.hour ?? "",
    minute: out.minute ?? "",
    dayPeriod: (out.dayPeriod ?? "").toUpperCase(),
  };
}

function numericParts(iso: string, timeZone: string) {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  const out: Record<string, string> = {};
  for (const p of formatter.formatToParts(new Date(iso))) out[p.type] = p.value;
  return { day: out.day ?? "", month: out.month ?? "", year: out.year ?? "" };
}

/** "20 · 02 · 2027" */
export function formatDateShort(iso: string, timeZone: string): string {
  const { day, month, year } = numericParts(iso, timeZone);
  return `${day} · ${month} · ${year}`;
}

/** "Saturday, 20 February 2027" */
export function formatDateLong(iso: string, timeZone: string): string {
  const p = parts(iso, timeZone);
  return `${p.weekday}, ${p.day} ${p.month} ${p.year}`;
}

/** "SATURDAY · 20 FEBRUARY 2027 · IBADAN" */
export function formatDateFooter(iso: string, timeZone: string, city: string): string {
  const p = parts(iso, timeZone);
  return [p.weekday, `${p.day} ${p.month} ${p.year}`, city].join(" · ").toUpperCase();
}

/** "6 February" */
export function formatDayMonth(iso: string, timeZone: string): string {
  const p = parts(iso, timeZone);
  return `${p.day} ${p.month}`;
}

/** "6 February 2027" */
export function formatDayMonthYear(iso: string, timeZone: string): string {
  const p = parts(iso, timeZone);
  return `${p.day} ${p.month} ${p.year}`;
}

/** "8:00 AM" */
export function formatTime(iso: string, timeZone: string): string {
  const p = parts(iso, timeZone);
  return `${p.hour}:${p.minute} ${p.dayPeriod}`;
}
