import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { HeaderSkeleton } from "@/features/dashboard/DashboardShell";
import { EditorFrame, SectionList } from "@/features/editor/EditorFrame";
import { PreviewFrame } from "@/features/editor/ui";
import { requireUser } from "@/lib/auth/user";
import { draftView, getEditableInvitation } from "@/lib/editor/load";
import { SECTIONS, sectionDone, sectionUnlocked } from "@/lib/editor/sections";

export const metadata: Metadata = { title: "Your invitation" };

async function Overview({ params }: PageProps<"/dashboard/[id]">) {
  const { id } = await params;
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
  const ready = draftView(inv).ok;
  const next = required.find(
    (s) => !sectionDone(s.key, inv.draft, { rsvpDeadline: inv.rsvpDeadline }),
  );

  return (
    <EditorFrame user={user} inv={inv}>
      <h1 className="font-display text-4xl font-medium text-ink sm:text-5xl">
        Personalise your invitation
      </h1>
      <p className="mt-2 text-base text-muted">
        {doneAll} of {unlocked.length} sections filled in. Your guests see nothing until you go
        live.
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
            <p className="font-display text-2xl text-ink">Your invitation is ready to preview</p>
            <p className="mt-1 text-sm text-muted">
              Add your story, photos and more, then go live when you are happy.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href={`/preview/${inv.id}`}
                target="_blank"
                className="rounded-full bg-wine px-5 py-2.5 text-sm font-semibold text-paper hover:bg-wine-dark"
              >
                Open the preview
              </Link>
              <span className="rounded-full border border-ink/15 px-5 py-2.5 text-sm text-muted">
                Go live: coming with payments
              </span>
            </div>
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

      <section className="mt-8 lg:hidden" aria-label="Sections">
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
