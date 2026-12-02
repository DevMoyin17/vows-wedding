import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { HeaderSkeleton } from "@/features/dashboard/DashboardShell";
import { EditorFrame } from "@/features/editor/EditorFrame";
import {
  ContactForm,
  CoupleForm,
  DateForm,
  DesignForm,
  DressCodeForm,
  EventsForm,
  MessagesForm,
  RsvpForm,
  StoryForm,
} from "@/features/editor/forms";
import { requireUser } from "@/lib/auth/user";
import { getCatalogue } from "@/lib/catalogue";
import {
  contactValues,
  coupleValues,
  dateValues,
  dressCodeValues,
  eventValues,
  messageValues,
  rsvpValues,
  storyValues,
  themeValues,
} from "@/lib/editor/initial";
import { getEditableInvitation, type EditableInvitation } from "@/lib/editor/load";
import { packageFor, sectionDef, sectionUnlocked, type SectionDef } from "@/lib/editor/sections";
import { templateAllowed, TEMPLATES } from "@/lib/invitation/templates";
import { SWATCHES } from "@/lib/invitation/theme";

export const metadata: Metadata = { title: "Edit your invitation" };

const PACKAGE_NAMES = { essential: "Essential", signature: "Signature", luxe: "Luxe" } as const;

async function SectionEditor({ inv, section }: { inv: EditableInvitation; section: SectionDef }) {
  const d = inv.draft;
  switch (section.key) {
    case "couple":
      return <CoupleForm id={inv.id} initial={coupleValues(d)} />;
    case "date":
      return <DateForm id={inv.id} initial={dateValues(d)} />;
    case "events":
      return <EventsForm id={inv.id} initial={eventValues(d)} />;
    case "rsvp":
      return <RsvpForm id={inv.id} initial={rsvpValues(inv.rsvpDeadline, inv.sharedSeatCap)} />;
    case "story":
      return <StoryForm id={inv.id} initial={storyValues(d)} />;
    case "dressCode":
      return <DressCodeForm id={inv.id} initial={dressCodeValues(d)} />;
    case "messages":
      return <MessagesForm id={inv.id} initial={messageValues(d)} />;
    case "contact":
      return <ContactForm id={inv.id} initial={contactValues(d)} />;
    case "design": {
      const catalogue = await getCatalogue();
      const options = catalogue.templates.map((t) => ({
        slug: t.slug,
        name: t.name,
        screen: t.screens.card,
        allowed: templateAllowed(TEMPLATES[t.slug], inv.package),
        needs: `With ${PACKAGE_NAMES[t.minPackage]}`,
      }));
      return (
        <DesignForm
          id={inv.id}
          options={options}
          current={inv.template}
          swatches={SWATCHES}
          theme={themeValues(d)}
          anyColour={inv.package === "luxe"}
        />
      );
    }
  }
}

async function Editor({ params }: PageProps<"/dashboard/[id]/[section]">) {
  const { id, section: key } = await params;
  const user = await requireUser(`/dashboard/${id}/${key}`);
  const inv = await getEditableInvitation(id);
  const section = sectionDef(key);
  if (!inv || !section) notFound();
  const unlocked = sectionUnlocked(section, inv.package);

  return (
    <EditorFrame user={user} inv={inv} active={section.key}>
      <Link
        href={`/dashboard/${inv.id}`}
        className="text-sm font-medium text-muted hover:text-wine lg:hidden"
      >
        ← All sections
      </Link>
      <h1 className="mt-2 font-display text-4xl font-medium text-ink">{section.title}</h1>
      <p className="mt-1 mb-8 text-base text-muted">{section.blurb}</p>
      {unlocked ? (
        <SectionEditor inv={inv} section={section} />
      ) : (
        <div className="rounded-2xl border border-dashed border-ink/20 bg-paper p-8 text-center">
          <p className="font-display text-2xl text-ink">
            {section.title} comes with{" "}
            {section.feature ? PACKAGE_NAMES[packageFor(section.feature)] : "a higher package"}
          </p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
            Upgrade your package to add it. You only pay the difference, when you go live.
          </p>
        </div>
      )}
    </EditorFrame>
  );
}

export default function SectionEditorPage(props: PageProps<"/dashboard/[id]/[section]">) {
  return (
    <Suspense fallback={<HeaderSkeleton />}>
      <Editor {...props} />
    </Suspense>
  );
}
