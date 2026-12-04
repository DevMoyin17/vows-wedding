import type { Features } from "@/lib/invitation/packages";
import { SLUGS, type SceneNumber } from "./routes";

/**
 * The single-page order. `id` is the scroll target (and the clean URL);
 * `short` is the desktop nav label. Sections a package does not include are
 * left out entirely: no DOM node, no menu entry, no URL.
 */
export type Section = {
  n: SceneNumber;
  id: string;
  label: string;
  short: string;
  note: string;
};

export function buildSections(features: Features, dateShort: string): Section[] {
  const all: (Section & { feature?: keyof Features })[] = [
    {
      n: 1,
      id: "invitation",
      label: "The invitation",
      short: "Invitation",
      note: "Open the envelope",
    },
    { n: 2, id: SLUGS[2], label: "The couple", short: "Couple", note: "Invitation card" },
    {
      n: 3,
      id: SLUGS[3],
      label: "Save the date",
      short: "Date",
      note: dateShort,
      feature: "saveTheDate",
    },
    { n: 4, id: SLUGS[4], label: "Our story", short: "Story", note: "Letters", feature: "story" },
    {
      n: 6,
      id: SLUGS[6],
      label: "Wedding details",
      short: "Details",
      note: "Ceremony & reception",
    },
    {
      n: 7,
      id: SLUGS[7],
      label: "Our gallery",
      short: "Gallery",
      note: "Moments",
      feature: "gallery",
    },
    {
      n: 8,
      id: SLUGS[8],
      label: "RSVP",
      short: "RSVP",
      note: "The favour of a reply",
      feature: "rsvp",
    },
    { n: 9, id: SLUGS[9], label: "With gratitude", short: "With love", note: "Closing" },
  ];
  return all
    .filter((s) => !s.feature || features[s.feature])
    .map((s) => ({ n: s.n, id: s.id, label: s.label, short: s.short, note: s.note }));
}

export function sectionFor(sections: Section[], n: number): Section | undefined {
  return sections.find((s) => s.n === n);
}

/** Sections on the main invitation page (the envelope is its own page). */
export function mainSections(sections: Section[]): Section[] {
  return sections.filter((s) => s.n >= 2);
}
