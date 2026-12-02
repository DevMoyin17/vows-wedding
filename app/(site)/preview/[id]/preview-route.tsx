import { notFound } from "next/navigation";
import { Suspense } from "react";
import { InvitationExperience } from "@/features/guest/InvitationExperience";
import { sceneFromSegment } from "@/features/guest/lib/routes";
import { draftView, getEditableInvitation } from "@/lib/editor/load";
import { SECTIONS, sectionDone } from "@/lib/editor/sections";
import { sectionExists } from "@/lib/invitation/routing";

export type PreviewRouteProps = { params: Promise<{ id: string; section?: string }> };

/** Shown instead of the invitation while required sections are still empty. */
function NotYet({ id, missing }: { id: string; missing: string[] }) {
  return (
    <main
      style={{
        minHeight: "100svh",
        display: "grid",
        placeItems: "center",
        padding: 32,
        textAlign: "center",
        background: "#f8f1e7",
        color: "#241016",
        fontFamily: "var(--font-body), system-ui, sans-serif",
      }}
    >
      <div style={{ maxWidth: 320 }}>
        <p
          style={{
            fontFamily: "var(--font-display), Georgia, serif",
            fontSize: 30,
            lineHeight: 1.15,
            margin: 0,
          }}
        >
          Your preview appears here
        </p>
        <p style={{ marginTop: 12, fontSize: 14, lineHeight: 1.6, color: "#75665f" }}>
          Fill in {missing.join(", ")} and your invitation will come to life.
        </p>
        <a
          href={`/dashboard/${id}`}
          target="_top"
          style={{
            display: "inline-block",
            marginTop: 16,
            color: "#a3263e",
            fontWeight: 600,
            fontSize: 14,
          }}
        >
          Back to the editor
        </a>
      </div>
    </main>
  );
}

async function PreviewRoute({ params }: PreviewRouteProps) {
  const { id, section } = await params;
  const inv = await getEditableInvitation(id);
  if (!inv) notFound();

  const result = draftView(inv);
  if (!result.ok) {
    const missing = SECTIONS.filter(
      (s) => s.required && !sectionDone(s.key, inv.draft, { rsvpDeadline: inv.rsvpDeadline }),
    ).map((s) => s.title.toLowerCase());
    return <NotYet id={id} missing={missing.length ? missing : ["the remaining sections"]} />;
  }

  const view = result.view;
  const segments = section ? [section] : [];
  if (!sectionExists(segments, view.package)) notFound();

  return (
    <InvitationExperience
      view={view}
      guest={null}
      initialScene={sceneFromSegment(section)}
      base={`/preview/${id}`}
      preview
    />
  );
}

export function PreviewRoutePage(props: PreviewRouteProps) {
  return (
    <Suspense fallback={<main className="opening-page" />}>
      <PreviewRoute {...props} />
    </Suspense>
  );
}
