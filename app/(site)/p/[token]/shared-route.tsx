import { notFound } from "next/navigation";
import { Suspense } from "react";
import { InvitationExperience } from "@/features/guest/InvitationExperience";
import { sceneFromSegment } from "@/features/guest/lib/routes";
import { getSharedPreview } from "@/lib/editor/shared";
import { sectionExists } from "@/lib/invitation/routing";

type Props = { params: Promise<{ token: string; section?: string }> };

async function SharedRoute({ params }: Props) {
  const { token, section } = await params;
  const result = await getSharedPreview(token);
  // unknown links and drafts that are not complete yet look the same
  if (!result?.ok) notFound();

  const view = result.view;
  if (!sectionExists(section ? [section] : [], view.package)) notFound();

  return (
    <>
      <p className="preview-ribbon" role="note">
        Preview · not live yet
      </p>
      <InvitationExperience
        view={view}
        guest={null}
        initialScene={sceneFromSegment(section)}
        base={`/p/${token}`}
        preview
      />
    </>
  );
}

export function SharedRoutePage(props: Props) {
  return (
    <Suspense fallback={<main className="opening-page" />}>
      <SharedRoute {...props} />
    </Suspense>
  );
}
