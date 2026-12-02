import type { NextRequest } from "next/server";
import { sendMail } from "@/lib/mail/send";
import { archiveSoonEmail, deadlineReminderEmail, draftReminderEmail } from "@/lib/mail/templates";
import { SITE_URL } from "@/lib/site";
import { adminClient, adminConfigured } from "@/lib/supabase/admin";

/**
 * GET /api/cron/daily: the timed emails, once a day (vercel.json; Vercel
 * calls it with "Authorization: Bearer $CRON_SECRET").
 *
 *  - draft_reminder: a draft started 3 days ago and never paid for
 *  - rsvp_deadline:  a live invitation whose replies close in 1–2 days
 *  - archive_soon:   a live invitation archived in 2–3 days
 *
 * Archiving itself runs in the database every hour (pg_cron). mail_log makes
 * every email go out once, however often this runs.
 */

const site = SITE_URL.replace(/\/$/, "");
const DAY = 86_400_000;

const longDate = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Africa/Lagos",
  }).format(new Date(iso));

type Couple = { email: string; name: string | null };
type Row = {
  id: string;
  owner_id: string | null;
  draft_content: unknown;
  content: unknown;
  expires_at: string | null;
  rsvp_deadline: string | null;
};

function namesOf(row: Row, fallback: string) {
  const c = (
    (row.content ?? row.draft_content ?? {}) as { couple?: { first?: string; second?: string } }
  ).couple;
  return c?.first && c?.second ? `${c.first} & ${c.second}` : fallback;
}

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  if (!adminConfigured()) return Response.json({ skipped: "SUPABASE_SERVICE_ROLE_KEY not set" });

  const db = adminClient();
  const now = Date.now();
  const iso = (ms: number) => new Date(ms).toISOString();
  const cols = "id, owner_id, draft_content, content, expires_at, rsvp_deadline";

  const [drafts, deadlines, archiving] = await Promise.all([
    db
      .from("invitations")
      .select(cols)
      .eq("status", "draft")
      .is("paid_package", null)
      .gte("created_at", iso(now - 4 * DAY))
      .lt("created_at", iso(now - 3 * DAY)),
    db
      .from("invitations")
      .select(cols)
      .eq("status", "published")
      .gte("rsvp_deadline", iso(now + DAY))
      .lt("rsvp_deadline", iso(now + 2 * DAY)),
    db
      .from("invitations")
      .select(cols)
      .eq("status", "published")
      .gte("expires_at", iso(now + 2 * DAY))
      .lt("expires_at", iso(now + 3 * DAY)),
  ]);

  // the couples' addresses, in one query
  const all = [
    ...(drafts.data ?? []),
    ...(deadlines.data ?? []),
    ...(archiving.data ?? []),
  ] as Row[];
  const ownerIds = [...new Set(all.flatMap((r) => (r.owner_id ? [r.owner_id] : [])))];
  const { data: owners } = ownerIds.length
    ? await db.from("profiles").select("id, email, full_name").in("id", ownerIds)
    : { data: [] };
  const couple = new Map<string, Couple>(
    (owners ?? []).map((o) => [o.id, { email: o.email, name: o.full_name }]),
  );

  const sent: Record<string, number> = { draft_reminder: 0, rsvp_deadline: 0, archive_soon: 0 };

  /** claim the email in mail_log first (unique per kind + invitation), then send */
  async function once(
    kind: string,
    row: Row,
    build: (to: Couple) => Parameters<typeof sendMail>[0],
  ) {
    const to = row.owner_id ? couple.get(row.owner_id) : undefined;
    if (!to) return;
    const { error } = await db.from("mail_log").insert({ kind, invitation_id: row.id });
    if (error) return; // already sent (or the log is unavailable): never send twice
    await sendMail(build(to));
    sent[kind]! += 1;
  }

  for (const row of (drafts.data ?? []) as Row[]) {
    await once("draft_reminder", row, (to) =>
      draftReminderEmail({
        to: { email: to.email, name: to.name },
        names: namesOf(row, to.name ?? "Hello"),
        dashboardUrl: `${site}/dashboard/${row.id}`,
      }),
    );
  }

  for (const row of (deadlines.data ?? []) as Row[]) {
    const { count } = await db
      .from("rsvps")
      .select("id", { count: "exact", head: true })
      .eq("invitation_id", row.id);
    await once("rsvp_deadline", row, (to) =>
      deadlineReminderEmail({
        to: { email: to.email, name: to.name },
        deadline: longDate(row.rsvp_deadline!),
        replies: count ?? 0,
        repliesUrl: `${site}/dashboard/${row.id}/guests`,
      }),
    );
  }

  for (const row of (archiving.data ?? []) as Row[]) {
    await once("archive_soon", row, (to) =>
      archiveSoonEmail({
        to: { email: to.email, name: to.name },
        names: namesOf(row, to.name ?? "Hello"),
        date: longDate(row.expires_at!),
        dashboardUrl: `${site}/dashboard/${row.id}`,
      }),
    );
  }

  return Response.json({ ok: true, sent });
}
