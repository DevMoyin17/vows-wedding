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
import { GalleryEditor, MusicEditor, PhotoSlot, SongLinkEditor } from "@/features/editor/media";
import { SectionSwitch } from "@/features/editor/SectionSwitch";
import { SongLibrary } from "@/features/editor/SongLibrary";
import { NextBar, NextStepProvider } from "@/features/editor/ui";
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
import { GALLERY_LIMIT } from "@/lib/editor/media";
import {
  HIDEABLE_LABELS,
  hideableSection,
  nextSectionAfter,
  packageFor,
  sectionDef,
  sectionUnlocked,
  type SectionDef,
  type SectionKey,
} from "@/lib/editor/sections";
import { isTemplateSlug, templateAllowed, TEMPLATES } from "@/lib/invitation/templates";
import { resolvedColours, SWATCHES } from "@/lib/invitation/theme";

export const metadata: Metadata = { title: "Edit your invitation" };

const PACKAGE_NAMES = { essential: "Essential", signature: "Signature", luxe: "Luxe" } as const;

type Draft = Record<string, unknown>;

/** The photo behind a key in the draft, for thumbnails. */
function photoOf(d: Draft, key: unknown): { key: string; src: string } | undefined {
  if (typeof key !== "string") return undefined;
  const photo = (d.photos as Record<string, { src?: string }> | undefined)?.[key];
  return photo?.src ? { key, src: photo.src } : undefined;
}

/** Sections without a form: uploads and picks save straight away. */
const SAVES_AS_IT_GOES: ReadonlySet<SectionKey> = new Set(["photos", "gallery", "music"]);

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
    case "story": {
      const story = storyValues(d);
      const chapters = (d.story as { chapters?: { photo?: string }[] } | undefined)?.chapters ?? [];
      return (
        <>
          <StoryForm id={inv.id} initial={story} />
          {chapters.length > 0 && (
            <div className="mt-10 space-y-3">
              <h2 className="font-display text-2xl text-ink">Chapter photos</h2>
              {story.chapters.map((c, i) => (
                <PhotoSlot
                  key={i}
                  id={inv.id}
                  role={`story:${i}`}
                  label={c.title || `Chapter ${i + 1}`}
                  current={photoOf(d, chapters[i]?.photo)}
                />
              ))}
            </div>
          )}
        </>
      );
    }
    case "photos":
      return (
        <div className="space-y-4">
          <PhotoSlot
            id={inv.id}
            role="hero"
            label="Your portrait"
            hint="On the invitation card. A portrait (taller than wide) looks best."
            current={photoOf(d, d.heroPhoto)}
          />
          <PhotoSlot
            id={inv.id}
            role="saveTheDate"
            label="Countdown photo"
            hint="Behind the countdown to your day."
            current={photoOf(d, d.saveTheDatePhoto)}
          />
        </div>
      );
    case "gallery": {
      const items = Array.isArray(d.gallery) ? (d.gallery as { photo?: string }[]) : [];
      return (
        <GalleryEditor
          id={inv.id}
          limit={GALLERY_LIMIT[inv.package]}
          photos={items.map((g) => photoOf(d, g.photo)).filter((p) => p !== undefined)}
        />
      );
    }
    case "music": {
      const music = d.music as
        { label?: string; src?: string; credit?: { artist?: string; url?: string } } | undefined;
      const fromLibrary =
        music?.credit?.artist && music.credit.url
          ? { title: music.label ?? "Our song", artist: music.credit.artist, url: music.credit.url }
          : undefined;
      return (
        <div className="space-y-8">
          <SongLibrary id={inv.id} current={fromLibrary} />
          <MusicEditor
            id={inv.id}
            current={music?.src ? { label: music.label ?? "Our song", src: music.src } : undefined}
          />
          <SongLinkEditor
            id={inv.id}
            current={typeof d.songLink === "string" ? d.songLink : undefined}
          />
        </div>
      );
    }
    case "dressCode":
      return (
        <DressCodeForm
          id={inv.id}
          initial={dressCodeValues(d)}
          theme={
            isTemplateSlug(inv.template)
              ? resolvedColours(inv.template, themeValues(d))
              : themeValues(d)
          }
        />
      );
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
  const next = nextSectionAfter(section.key, inv.package);
  const hideable = hideableSection(section.key);
  const hiddenNow = Array.isArray(inv.draft.hidden) ? (inv.draft.hidden as string[]) : [];
  const nextStep = next
    ? { href: `/dashboard/${inv.id}/${next.key}`, title: next.title }
    : { href: `/dashboard/${inv.id}`, title: "All sections", last: true };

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
      {unlocked && hideable && (
        <SectionSwitch
          id={inv.id}
          section={section.key}
          label={HIDEABLE_LABELS[hideable]}
          shown={!hiddenNow.includes(hideable)}
        />
      )}
      <NextStepProvider value={nextStep}>
        {unlocked ? (
          <>
            <SectionEditor inv={inv} section={section} />
            {SAVES_AS_IT_GOES.has(section.key) && <NextBar />}
          </>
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
        {!unlocked && <NextBar />}
      </NextStepProvider>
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
