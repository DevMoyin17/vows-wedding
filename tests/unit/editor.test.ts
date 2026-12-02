import { describe, expect, it } from "vitest";
import { dateValues, eventValues, storyValues } from "@/lib/editor/initial";
import { applyChange, parseSection, splitLocal } from "@/lib/editor/parse";
import { SECTIONS, sectionDone, sectionUnlocked } from "@/lib/editor/sections";
import { invitationContentSchema } from "@/lib/invitation/schema";
import { themeStyle } from "@/lib/invitation/theme";

const ctx = (pkg: "essential" | "signature" | "luxe" = "signature", draft = {}) => ({
  package: pkg,
  draft,
});

describe("sections and packages", () => {
  it("locks story, gallery, music, dress code and messages on Essential", () => {
    const locked = SECTIONS.filter((s) => !sectionUnlocked(s, "essential")).map((s) => s.key);
    expect(locked).toEqual(["story", "gallery", "music", "dressCode", "messages"]);
    expect(SECTIONS.every((s) => sectionUnlocked(s, "luxe"))).toBe(true);
  });

  it("knows when the essentials are filled in", () => {
    const empty = { rsvpDeadline: null };
    expect(sectionDone("couple", {}, empty)).toBe(false);
    expect(sectionDone("couple", { couple: { first: "Ada", second: "Tobi" } }, empty)).toBe(true);
    expect(sectionDone("events", { events: [{}] }, empty)).toBe(true);
    expect(sectionDone("rsvp", {}, { rsvpDeadline: "2027-02-06T23:59:59+01:00" })).toBe(true);
  });
});

describe("parsing section forms", () => {
  it("names and families", () => {
    const r = parseSection(
      "couple",
      {
        first: " Ada ",
        second: "Tobi",
        monogram: "",
        bride: "Mr & Mrs Obi",
        groom: "",
        requestLine: "join us",
      },
      ctx(),
    );
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.change.draft.couple).toEqual({ first: "Ada", second: "Tobi" });
      expect(r.change.draft.families).toEqual({ bride: "Mr & Mrs Obi" });
    }
    const bad = parseSection("couple", { first: "", second: "Tobi", requestLine: "x" }, ctx());
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.fields.first).toMatch(/first name/);
  });

  it("dates are Lagos time and read back the same", () => {
    const r = parseSection(
      "date",
      { day: "2027-03-06", time: "11:30", city: "Lagos", country: "" },
      ctx(),
    );
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.change.draft.date).toBe("2027-03-06T11:30:00+01:00");
      expect(dateValues(r.change.draft)).toMatchObject({
        day: "2027-03-06",
        time: "11:30",
        city: "Lagos",
      });
    }
    expect(splitLocal("2027-03-06T23:30:00+01:00")).toEqual({ day: "2027-03-06", time: "23:30" });
  });

  it("events: sorted, end after start, errors by position", () => {
    const fields = {
      "events.4.label": "Reception",
      "events.4.venue": "Hall",
      "events.4.address": "Ikoyi",
      "events.4.day": "2027-03-06",
      "events.4.start": "16:00",
      "events.4.end": "22:00",
      "events.1.label": "Church",
      "events.1.venue": "St Peter",
      "events.1.address": "VI",
      "events.1.day": "2027-03-06",
      "events.1.start": "10:00",
      "events.1.end": "",
    };
    const r = parseSection("events", fields, ctx());
    expect(r.ok).toBe(true);
    if (r.ok) {
      const events = r.change.draft.events as { label: string; fullAddress: string }[];
      expect(events.map((e) => e.label)).toEqual(["Church", "Reception"]);
      expect(events[0]!.fullAddress).toBe("VI");
      expect(eventValues(r.change.draft)[1]).toMatchObject({ start: "16:00", end: "22:00" });
    }
    const bad = parseSection("events", { ...fields, "events.4.end": "15:00" }, ctx());
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.fields["events.1.end"]).toMatch(/after the start/);
    expect(parseSection("events", {}, ctx()).ok).toBe(false);
  });

  it("story paragraphs split on blank lines and keep chapter photos", () => {
    const draft = {
      story: { chapters: [{ label: "2019", title: "Met", paragraphs: ["x"], photo: "met" }] },
    };
    const r = parseSection(
      "story",
      {
        intro: "",
        "chapters.0.label": "2019",
        "chapters.0.title": "We met",
        "chapters.0.text": "One.\n\nTwo.",
      },
      ctx("signature", draft),
    );
    expect(r.ok).toBe(true);
    if (r.ok) {
      const story = r.change.draft.story as {
        chapters: { paragraphs: string[]; photo?: string }[];
      };
      expect(story.chapters[0]!.paragraphs).toEqual(["One.", "Two."]);
      expect(story.chapters[0]!.photo).toBe("met");
      expect(storyValues(r.change.draft).chapters[0]!.text).toBe("One.\n\nTwo.");
    }
  });

  it("contact numbers become international; empty removes them", () => {
    const r = parseSection("contact", { whatsapp: "0803 123 4567" }, ctx());
    expect(r.ok && r.change.draft.contact).toEqual({ whatsapp: "+2348031234567" });
    const cleared = parseSection("contact", { whatsapp: "" }, ctx());
    expect(cleared.ok && applyChange({ contact: { whatsapp: "+234" } }, cleared.change)).toEqual(
      {},
    );
  });

  it("replies go to the invitation columns", () => {
    const r = parseSection("rsvp", { deadline: "2027-02-06", seatCap: "3" }, ctx());
    expect(r.ok && r.change.columns).toEqual({
      rsvp_deadline: "2027-02-06T23:59:59+01:00",
      shared_seat_cap: 3,
    });
    expect(parseSection("rsvp", { deadline: "", seatCap: "12" }, ctx()).ok).toBe(false);
  });
});

describe("design and colours", () => {
  it("only allows designs the package includes", () => {
    expect(parseSection("design", { template: "garden" }, ctx("essential")).ok).toBe(true);
    const r = parseSection("design", { template: "velvet" }, ctx("signature"));
    expect(r.ok).toBe(false);
  });

  it("curated colour sets on every package, any colour on Luxe", () => {
    const curated = { template: "royalty", accent: "#4a4f57", metal: "#9ea6ac" };
    expect(parseSection("design", curated, ctx("essential")).ok).toBe(true);
    const own = { template: "royalty", accent: "#123456", metal: "#abcdef" };
    expect(parseSection("design", own, ctx("essential")).ok).toBe(false);
    expect(parseSection("design", own, ctx("luxe")).ok).toBe(true);
  });

  it("colours become template tokens", () => {
    const style = themeStyle({ accent: "#123456", metal: "#b8933a" }) as Record<string, string>;
    expect(style["--tc-terracotta"]).toBe("#123456");
    expect(style["--foil-gradient"]).toContain("#b8933a");
    expect(themeStyle(undefined)).toBeUndefined();
  });

  it("the content schema accepts a theme", () => {
    const base = {
      couple: { first: "A", second: "B" },
      date: "2027-03-06T12:00:00+01:00",
      city: "Lagos",
      events: [
        {
          label: "Church",
          venue: "St Peter",
          address: "VI",
          fullAddress: "VI",
          start: "2027-03-06T10:00:00+01:00",
        },
      ],
    };
    expect(
      invitationContentSchema.safeParse({ ...base, theme: { accent: "#123456" } }).success,
    ).toBe(true);
    expect(invitationContentSchema.safeParse({ ...base, theme: { accent: "red" } }).success).toBe(
      false,
    );
  });
});

describe("photos in the draft", () => {
  it("places a photo by role and drops the one it replaces", async () => {
    const { placePhoto, droppedKeys, removePhoto, roleAllowed, newPhotoKey } =
      await import("@/lib/editor/media");
    const d0 = {};
    const d1 = placePhoto(d0, "pOld", { src: "/a.webp" }, "hero");
    expect(d1.heroPhoto).toBe("pOld");
    const d2 = placePhoto(d1, "pNew", { src: "/b.webp" }, "hero");
    expect(d2.heroPhoto).toBe("pNew");
    expect(droppedKeys(d1, d2)).toEqual(["pOld"]);

    const g = placePhoto(
      placePhoto(d2, "g1", { src: "/1" }, "gallery"),
      "g2",
      { src: "/2" },
      "gallery",
    );
    expect((g.gallery as unknown[]).length).toBe(2);
    const g2 = removePhoto(g, "g1");
    expect(g2.gallery).toEqual([{ photo: "g2" }]);
    expect(Object.keys(g2.photos as object).sort()).toEqual(["g2", "pNew"]);

    expect(roleAllowed("gallery", "essential")).toBe(false);
    expect(roleAllowed("hero", "essential")).toBe(true);
    expect(newPhotoKey()).toMatch(/^[a-zA-Z][a-zA-Z0-9]*$/);
  });

  it("a placed photo passes the content schema", async () => {
    const { placePhoto } = await import("@/lib/editor/media");
    const base = {
      couple: { first: "A", second: "B" },
      date: "2027-03-06T12:00:00+01:00",
      city: "Lagos",
      events: [
        {
          label: "Church",
          venue: "St Peter",
          address: "VI",
          fullAddress: "VI",
          start: "2027-03-06T10:00:00+01:00",
        },
      ],
    };
    const d = placePhoto(
      base,
      "pHero",
      { src: "https://x.supabase.co/storage/v1/object/public/invitation-media/a/b.webp" },
      "hero",
    );
    expect(invitationContentSchema.safeParse(d).success).toBe(true);
  });
});
