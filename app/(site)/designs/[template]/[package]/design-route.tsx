import { notFound } from "next/navigation";
import { Suspense } from "react";
import { InvitationExperience } from "@/features/guest/InvitationExperience";
import { sceneFromSegment } from "@/features/guest/lib/routes";
import type { GuestInfo } from "@/features/guest/context";
import { GALLERY_LIMIT } from "@/lib/editor/media";
import { getInvitationView } from "@/lib/invitation/load";
import { featuresFor } from "@/lib/invitation/packages";
import { sectionExists } from "@/lib/invitation/routing";
import { isTemplateSlug, templateAllowed, TEMPLATES } from "@/lib/invitation/templates";
import { DEFAULT_MESSAGES } from "@/lib/invitation/view";
import { DEMO_SLUG } from "@/lib/site";

type Props = { params: Promise<{ template: string; package: string; section?: string }> };

const PACKAGES = ["essential", "signature", "luxe"] as const;

/**
 * On Luxe every guest gets a personal link: the preview opens as one such guest,
 * so the reply card shows their name and reserved seats. Replies stay off.
 */
const SAMPLE_GUEST: GuestInfo = {
  token: "preview",
  name: "Adaeze Okafor",
  firstName: "Adaeze",
  seatsAllowed: 2,
  reply: null,
};

/**
 * /designs/<template>/<package>[/<section>]: any design, as the chosen package
 * shows it, filled with the demo couple. Couples choosing a design open it
 * from the gallery (/new) before they start. Replies are switched off
 * (preview), so nothing reaches the demo's guest list.
 */
async function DesignRoute({ params }: Props) {
  const { template, package: pkg, section } = await params;
  const plan = PACKAGES.find((p) => p === pkg);
  if (!plan || !isTemplateSlug(template)) notFound();
  const t = TEMPLATES[template];
  if (!templateAllowed(t, plan)) notFound();
  if (!sectionExists(section ? [section] : [], plan)) notFound();

  const demo = await getInvitationView(DEMO_SLUG);
  if (!demo) notFound();
  const features = featuresFor(plan);
  const view = {
    ...demo,
    package: plan,
    template: t,
    features,
    content: {
      ...demo.content,
      // the design's own colours, not the demo couple's
      theme: undefined,
      // the gallery holds what the package allows (Signature 4, Luxe all)
      gallery: demo.content.gallery.slice(0, GALLERY_LIMIT[plan]),
    },
    messages: features.customMessages ? demo.messages : DEFAULT_MESSAGES,
  };

  return (
    <InvitationExperience
      view={view}
      guest={features.personalLinks ? SAMPLE_GUEST : null}
      initialScene={sceneFromSegment(section)}
      base={`/designs/${template}/${plan}`}
      preview
    />
  );
}

export function DesignRoutePage(props: Props) {
  return (
    <Suspense fallback={<main className="opening-page" />}>
      <DesignRoute {...props} />
    </Suspense>
  );
}
