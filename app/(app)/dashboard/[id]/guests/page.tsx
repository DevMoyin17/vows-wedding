import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { HeaderSkeleton } from "@/features/dashboard/DashboardShell";
import { EditorFrame } from "@/features/editor/EditorFrame";
import { GuestList } from "@/features/guests/GuestList";
import { requireUser } from "@/lib/auth/user";
import { draftView, getEditableInvitation } from "@/lib/editor/load";
import { getGuests, getReplies } from "@/lib/guests/load";
import { replyTotals, type Reply } from "@/lib/guests/totals";
import { invitationUrl } from "@/lib/invitation/hosts";
import { featuresFor } from "@/lib/invitation/packages";

export const metadata: Metadata = { title: "Replies and guests" };

const FILTERS = { all: "All", yes: "Coming", no: "Not coming" } as const;
type Filter = keyof typeof FILTERS;

function when(iso: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Africa/Lagos",
  }).format(new Date(iso));
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-ink/10 bg-paper p-4">
      <p className="font-display text-3xl text-ink [font-variant-numeric:lining-nums_tabular-nums]">
        {value}
      </p>
      <p className="mt-0.5 text-sm text-muted">{label}</p>
    </div>
  );
}

function Locked({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-ink/20 bg-paper/60 p-5">
      <p className="font-medium text-ink">🔒 {title}</p>
      <p className="mt-1 text-sm text-muted">{text}</p>
    </div>
  );
}

async function Guests({ params, searchParams }: PageProps<"/dashboard/[id]/guests">) {
  const { id } = await params;
  const query = await searchParams;
  const user = await requireUser(`/dashboard/${id}/guests`);
  const inv = await getEditableInvitation(id);
  if (!inv) notFound();

  const detailed = inv.package !== "essential"; // seats, messages, filters
  const luxe = featuresFor(inv.package).personalLinks; // guest list, report
  const [replies, guests] = await Promise.all([
    getReplies(inv.id),
    luxe ? getGuests(inv.id) : Promise.resolve([]),
  ]);
  const totals = replyTotals(replies);
  const filter: Filter =
    detailed && (query.show === "yes" || query.show === "no") ? query.show : "all";
  const shown: Reply[] =
    filter === "yes"
      ? replies.filter((r) => r.choice === "accepts")
      : filter === "no"
        ? replies.filter((r) => r.choice === "declines")
        : replies;
  const replied = Object.fromEntries(
    replies.filter((r) => r.guestId).map((r) => [r.guestId as string, r.choice]),
  );
  const draft = draftView(inv);
  const names = draft.ok ? draft.view.couple.names : inv.slug;

  return (
    <EditorFrame user={user} inv={inv} page="guests">
      <h1 className="font-display text-4xl font-medium text-ink sm:text-5xl">Replies</h1>
      <p className="mt-2 text-base text-muted">
        {inv.status === "published"
          ? "Replies arrive here as guests answer."
          : "Replies open when your invitation goes live."}
      </p>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Replies" value={totals.replies} />
        <Stat label="Coming" value={totals.accepted} />
        <Stat label="Not coming" value={totals.declined} />
        <Stat
          label={detailed ? "Seats" : "Seats (Signature)"}
          value={detailed ? totals.seats : 0}
        />
      </div>

      <section className="mt-8" aria-labelledby="who">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="who" className="font-display text-2xl text-ink">
            Who&apos;s coming
          </h2>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {detailed &&
              (Object.keys(FILTERS) as Filter[]).map((f) => (
                <Link
                  key={f}
                  href={f === "all" ? `/dashboard/${inv.id}/guests` : `?show=${f}`}
                  aria-current={f === filter ? "page" : undefined}
                  className={`rounded-full px-3.5 py-1.5 ${
                    f === filter
                      ? "bg-wine text-paper"
                      : "border border-ink/15 text-ink hover:bg-ink/5"
                  }`}
                >
                  {FILTERS[f]}
                </Link>
              ))}
            {luxe && (
              <a
                href={`/dashboard/${inv.id}/guests/report`}
                download
                className="rounded-full border border-ink/15 px-3.5 py-1.5 text-ink hover:bg-ink/5"
              >
                Download report (CSV)
              </a>
            )}
          </div>
        </div>

        {shown.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-ink/20 p-8 text-center text-sm text-muted">
            {replies.length === 0 ? "No replies yet." : "No replies match this filter."}
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-ink/10 rounded-2xl border border-ink/10 bg-paper">
            {shown.map((r) => (
              <li key={r.id} className="px-5 py-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-medium text-ink">
                    {r.name}
                    <span
                      className={`ml-2 rounded-full px-2 py-0.5 text-xs font-semibold ${
                        r.choice === "accepts"
                          ? "bg-[#e3f1e7] text-[#1f6b3d]"
                          : "bg-ink/5 text-muted"
                      }`}
                    >
                      {r.choice === "accepts" ? "Coming" : "Not coming"}
                    </span>
                  </p>
                  {detailed && <p className="text-xs text-muted">{when(r.updatedAt)}</p>}
                </div>
                {detailed && (
                  <p className="mt-1 text-sm text-muted">
                    {r.choice === "accepts"
                      ? `${r.attendingCount} seat${r.attendingCount === 1 ? "" : "s"}`
                      : "Not coming"}
                    {r.phone ? ` · ${r.phone}` : ""}
                    {r.source === "personal" ? " · personal link" : ""}
                  </p>
                )}
                {detailed && r.note && (
                  <p className="mt-2 rounded-xl bg-cream px-3.5 py-2.5 text-sm text-ink">
                    “{r.note}”
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
        {!detailed && (
          <div className="mt-4">
            <Locked
              title="Seats, messages and filters"
              text="With Signature you see how many seats each guest needs, read their notes and filter the list."
            />
          </div>
        )}
      </section>

      <section className="mt-10" aria-labelledby="guest-list">
        <h2 id="guest-list" className="font-display text-2xl text-ink">
          Guest list
        </h2>
        <p className="mt-1 text-sm text-muted">
          Each guest gets a personal link with their name and seats, sent on WhatsApp.
        </p>
        <div className="mt-4">
          {luxe ? (
            <GuestList
              id={inv.id}
              guests={guests}
              baseUrl={invitationUrl(inv.slug)}
              names={names}
              replied={replied}
            />
          ) : (
            <Locked
              title="Guest list and personal links"
              text="With Luxe you add or import your guests, set seats for each and send everyone their own invitation on WhatsApp."
            />
          )}
        </div>
      </section>
    </EditorFrame>
  );
}

export default function GuestsPage(props: PageProps<"/dashboard/[id]/guests">) {
  return (
    <Suspense fallback={<HeaderSkeleton />}>
      <Guests {...props} />
    </Suspense>
  );
}
