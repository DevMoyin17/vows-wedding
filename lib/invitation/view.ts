import {
  formatDateFooter,
  formatDateLong,
  formatDateShort,
  formatDayMonth,
  formatDayMonthYear,
  formatTime,
} from "./dates";
import { visibleFeatures, GALLERY_LIMIT, type Features } from "./packages";
import {
  invitationContentSchema,
  invitationRecordSchema,
  type InvitationContent,
  type InvitationEvent,
  type PackageSlug,
} from "./schema";
import { templateFor, type Template } from "./templates";

/**
 * Everything the guest experience renders, computed once on the server from
 * the database record. Components read this and never format dates themselves.
 * It is plain data (no functions) so it can be passed to client components.
 */
export type InvitationView = {
  slug: string;
  package: PackageSlug;
  template: Template;
  features: Features;
  content: InvitationContent;
  couple: {
    first: string;
    second: string;
    /** "Simeon & Janet" */
    names: string;
    /** "S & J" */
    monogram: string;
    /** "SJ" */
    initials: string;
  };
  dates: {
    iso: string;
    /** "20 · 02 · 2027" */
    short: string;
    /** "Saturday, 20 February 2027" */
    long: string;
    /** "SATURDAY · 20 FEBRUARY 2027 · IBADAN" */
    footer: string;
  };
  rsvp: {
    deadlineIso: string | null;
    /** "6 February", or null when there is no deadline */
    by: string | null;
    /** "6 February 2027", or null when there is no deadline */
    byFull: string | null;
    sharedSeatCap: number;
  };
  events: (InvitationEvent & { time: string })[];
  /** Wording shown to guests: the couple's own on Signature/Luxe, else the defaults. */
  messages: { welcome: string; thankYou: string };
  updatedAt: string;
};

export const DEFAULT_MESSAGES = {
  welcome: "An invitation awaits you",
  thankYou: "Thank you for celebrating with us. Your presence is the finest gift.",
};

export type InvitationViewResult =
  { ok: true; view: InvitationView } | { ok: false; error: string; issues?: string[] };

export function buildInvitationView(raw: unknown): InvitationViewResult {
  const record = invitationRecordSchema.safeParse(raw);
  if (!record.success) {
    return { ok: false, error: "invalid_record", issues: record.error.issues.map(formatIssue) };
  }

  const parsed = invitationContentSchema.safeParse(record.data.content);
  if (!parsed.success) {
    return { ok: false, error: "invalid_content", issues: parsed.error.issues.map(formatIssue) };
  }

  const r = record.data;
  const template = templateFor(r.template);
  if (!template) return { ok: false, error: "unknown_template", issues: [r.template] };
  // the guest page shows no more gallery photos than the package allows
  const content = {
    ...parsed.data,
    gallery: parsed.data.gallery.slice(0, GALLERY_LIMIT[r.package]),
  };
  const tz = content.timeZone;
  const { first, second } = content.couple;
  const features = visibleFeatures(r.package, content.hidden);

  return {
    ok: true,
    view: {
      slug: r.slug,
      package: r.package,
      template,
      features,
      content,
      couple: {
        first,
        second,
        names: `${first} & ${second}`,
        monogram: content.couple.monogram ?? `${initial(first)} & ${initial(second)}`,
        initials: `${initial(first)}${initial(second)}`,
      },
      dates: {
        iso: content.date,
        short: formatDateShort(content.date, tz),
        long: formatDateLong(content.date, tz),
        footer: formatDateFooter(content.date, tz, content.city),
      },
      rsvp: {
        deadlineIso: r.rsvpDeadline,
        by: r.rsvpDeadline ? formatDayMonth(r.rsvpDeadline, tz) : null,
        byFull: r.rsvpDeadline ? formatDayMonthYear(r.rsvpDeadline, tz) : null,
        sharedSeatCap: r.sharedSeatCap,
      },
      events: content.events.map((e) => ({ ...e, time: formatTime(e.start, tz) })),
      messages: {
        welcome: (features.customMessages && content.messages?.welcome) || DEFAULT_MESSAGES.welcome,
        thankYou:
          (features.customMessages && content.messages?.thankYou) || DEFAULT_MESSAGES.thankYou,
      },
      updatedAt: r.updatedAt,
    },
  };
}

function initial(name: string): string {
  return name.trim().charAt(0).toUpperCase();
}

function formatIssue(issue: { path: PropertyKey[]; message: string }): string {
  const path = issue.path.map(String).join(".");
  return path ? `${path}: ${issue.message}` : issue.message;
}
