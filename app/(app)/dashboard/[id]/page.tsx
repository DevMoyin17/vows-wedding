import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { HeaderSkeleton } from "@/features/dashboard/DashboardShell";
import { EditorFrame, SectionList } from "@/features/editor/EditorFrame";
import { Alert } from "@/features/auth/forms";
import { GoLivePanel } from "@/features/editor/GoLive";
import { SharePreview } from "@/features/editor/SharePreview";
import { ShareKit } from "@/features/editor/ShareKit";
import { invitationUrl } from "@/lib/invitation/hosts";
import { qrSvg } from "@/lib/share/qr";
import { getReplies } from "@/lib/guests/load";
import { replyTotals } from "@/lib/guests/totals";
import { SITE_URL } from "@/lib/site";
import { sessionClient } from "@/lib/supabase/session";
import { PreviewFrame } from "@/features/editor/ui";
import { formatNaira, getCatalogue } from "@/lib/catalogue";
import { requireUser } from "@/lib/auth/user";
import { draftView, getEditableInvitation } from "@/lib/editor/load";
import { SECTIONS, sectionDone, sectionUnlocked } from "@/lib/editor/sections";

export const metadata: Metadata = { title: "Your invitation" };

const RANK = { essential: 0, signature: 1, luxe: 2 } as const;

const NOTICES: Record<string, { tone: "notice" | "error"; text: string }> = {
  paid: { tone: "notice", text: "Payment received. Thank you! Your invitation is live." },
  published: { tone: "notice", text: "Published. Your guests now see the latest version." },
  pending: {
    tone: "notice",
    text: "We are waiting for Bachs to confirm your payment. This page will show it once it does; refresh in a minute.",
  },
  failed: {
    tone: "error",
    text: "That payment didn't go through. You have not been charged; please try again.",
  },
  cancelled: {
    tone: "notice",
    text: "Payment cancelled. Your draft is safe; go live whenever you are ready.",
  },
};

async function Overview({ params, searchParams }: PageProps<"/dashboard/[id]">) {
  const { id } = await params;
  const query = await searchParams;
  const user = await requireUser(`/dashboard/${id}`);
  const inv = await getEditableInvitation(id);
  if (!inv) notFound();

  const required = SECTIONS.filter((s) => s.required);
  const doneRequired = required.filter((s) =>
    sectionDone(s.key, inv.draft, { rsvpDeadline: inv.rsvpDeadline }),
  ).length;
  const unlocked = SECTIONS.filter((s) => sectionUnlocked(s, inv.package));
  const doneAll = unlocked.filter((s) =>
    sectionDone(s.key, inv.draft, { rsvpDeadline: inv.rsvpDeadline }),
  ).length;
  const draft = draftView(inv);
  const ready = draft.ok;
  const supabase = await sessionClient();
  const { data: shareToken } = await supabase.rpc("preview_token", { p_invitation: inv.id });
  const live = inv.status === "published";
  const totals = live ? replyTotals(await getReplies(inv.id)) : null;
  const address = invitationUrl(inv.slug);
  const qr = live ? await qrSvg(address) : null;
  const names = draft.ok ? draft.view.couple.names : inv.slug;
  const { prices } = await getCatalogue();
  const paid = inv.paidPackage !== null && RANK[inv.paidPackage] >= RANK[inv.package];
  const due = prices[inv.package] - (inv.paidPackage ? prices[inv.paidPackage] : 0);
  const notice =
    query.paid === "1"
      ? NOTICES.paid
      : query.published === "1"
        ? NOTICES.published
        : typeof query.payment === "string"
          ? NOTICES[query.payment]
          : undefined;
  const next = required.find(
    (s) => !sectionDone(s.key, inv.draft, { rsvpDeadline: inv.rsvpDeadline }),
  );

  return (
    <EditorFrame user={user} inv={inv} page="overview">
      {notice && (
        <Alert tone={notice.tone} clear={["paid", "published", "payment"]}>
          {notice.text}
        </Alert>
      )}
      <h1 className="font-display text-4xl font-medium text-ink sm:text-5xl">
        Personalise your invitation
      </h1>
      <p className="mt-2 text-base text-muted">
        {doneAll} of {unlocked.length} sections filled in.{" "}
        {live
          ? "Your guests see the published version; edits wait in your draft."
          : "Your guests see nothing until you go live."}
      </p>

      <div className="mt-6 h-2 overflow-hidden rounded-full bg-ink/10">
        <div
          className="h-full rounded-full bg-wine transition-all"
          style={{ width: `${Math.round((doneAll / unlocked.length) * 100)}%` }}
        />
      </div>

      <div className="mt-8 rounded-2xl border border-ink/10 bg-paper p-6">
        {ready ? (
          <>
            <p className="font-display text-2xl text-ink">
              {live ? "Preview your draft" : "Your invitation is ready to preview"}
            </p>
            <p className="mt-1 text-sm text-muted">
              {live
                ? "See your edits before you publish them."
                : "Add your story, photos and more, then go live when you are happy."}
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href={`/preview/${inv.id}`}
                target="_blank"
                className="rounded-full bg-wine px-5 py-2.5 text-sm font-semibold text-paper hover:bg-wine-dark"
              >
                Open the preview
              </Link>
            </div>
            {!live && <SharePreview id={inv.id} token={shareToken ?? null} origin={SITE_URL} />}
          </>
        ) : (
          <>
            <p className="font-display text-2xl text-ink">
              {doneRequired} of {required.length} essentials done
            </p>
            <p className="mt-1 text-sm text-muted">
              Fill in your names, date and programme to see your invitation come to life.
            </p>
            {next && (
              <Link
                href={`/dashboard/${inv.id}/${next.key}`}
                className="mt-4 inline-flex rounded-full bg-wine px-5 py-2.5 text-sm font-semibold text-paper hover:bg-wine-dark"
              >
                Continue: {next.title}
              </Link>
            )}
          </>
        )}
      </div>

      {totals && (
        <Link
          href={`/dashboard/${inv.id}/guests`}
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-paper p-5 hover:border-wine/40"
        >
          <span className="font-display text-2xl text-ink [font-variant-numeric:lining-nums]">
            {totals.accepted} coming · {totals.declined} not coming
          </span>
          <span className="text-sm font-semibold text-wine">See replies →</span>
        </Link>
      )}

      {live && qr && (
        <div className="mt-6">
          <ShareKit id={inv.id} url={address} names={names} qrSvg={qr} />
        </div>
      )}

      <div className="mt-6">
        <GoLivePanel
          id={inv.id}
          ready={ready}
          live={live}
          paid={paid}
          pkg={inv.package}
          paidPkg={inv.paidPackage}
          dueLabel={`${formatNaira(Math.max(due, 0))}${inv.paidPackage ? " (upgrade)" : ""}`}
          prices={{
            essential: formatNaira(prices.essential),
            signature: formatNaira(prices.signature),
            luxe: formatNaira(prices.luxe),
          }}
        />
      </div>

      <section className="mt-8 lg:hidden" aria-label="Sections">
        <Link
          href={`/dashboard/${inv.id}/guests`}
          className="mb-4 flex items-center justify-between rounded-xl border border-ink/10 bg-paper px-4 py-3 text-sm font-medium text-ink"
        >
          Replies &amp; guests
          <span aria-hidden="true">→</span>
        </Link>
        <SectionList inv={inv} />
        <div className="mt-8">
          <PreviewFrame src={`/preview/${inv.id}/the-couple`} />
        </div>
      </section>
    </EditorFrame>
  );
}

export default function InvitationOverviewPage(props: PageProps<"/dashboard/[id]">) {
  return (
    <Suspense fallback={<HeaderSkeleton />}>
      <Overview {...props} />
    </Suspense>
  );
}
