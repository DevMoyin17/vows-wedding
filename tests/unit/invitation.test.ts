import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  formatDateFooter,
  formatDateLong,
  formatDateShort,
  formatDayMonth,
  formatTime,
} from "@/lib/invitation/dates";
import { buildIcs, calendarEntry, calendarLink, escapeText, fold } from "@/lib/invitation/ics";
import { featuresFor } from "@/lib/invitation/packages";
import { invitationContentSchema } from "@/lib/invitation/schema";
import { colourName, dressPalette, SWATCHES } from "@/lib/invitation/theme";
import { saveTheDatePhoto } from "@/features/guest/lib/photos";
import { templateAllowed, templateFor, templatesFor, TEMPLATES } from "@/lib/invitation/templates";
import { buildInvitationView, type InvitationView } from "@/lib/invitation/view";

const seed = JSON.parse(readFileSync("supabase/seed/simeon-janet.json", "utf8"));

/** Shape the seed like the get_invitation RPC response. */
function record(overrides: Record<string, unknown> = {}) {
  return {
    slug: seed.slug,
    template: seed.template,
    package: seed.package,
    content: structuredClone(seed.content),
    rsvpDeadline: "2027-02-06T22:59:59+00:00",
    sharedSeatCap: 2,
    updatedAt: "2026-12-01T15:00:00+00:00",
    ...overrides,
  };
}

function view(overrides: Record<string, unknown> = {}): InvitationView {
  const result = buildInvitationView(record(overrides));
  if (!result.ok) throw new Error(`${result.error}: ${result.issues?.join("; ")}`);
  return result.view;
}

describe("content schema", () => {
  it("accepts the Simeon & Janet seed", () => {
    expect(invitationContentSchema.safeParse(seed.content).success).toBe(true);
  });

  it("rejects a reference to a photo that does not exist", () => {
    const content = structuredClone(seed.content);
    content.gallery.push({ photo: "missing" });
    const result = invitationContentSchema.safeParse(content);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["gallery", 6, "photo"]);
  });

  it("rejects an event that ends before it starts", () => {
    const content = structuredClone(seed.content);
    content.events[0].end = "2027-02-20T07:00:00+01:00";
    expect(invitationContentSchema.safeParse(content).success).toBe(false);
  });

  it("requires dates with a time zone offset", () => {
    const content = structuredClone(seed.content);
    content.date = "2027-02-20T08:00:00";
    expect(invitationContentSchema.safeParse(content).success).toBe(false);
  });

  it("rejects an unknown time zone", () => {
    const content = structuredClone(seed.content);
    content.timeZone = "Mars/Olympus";
    expect(invitationContentSchema.safeParse(content).success).toBe(false);
  });

  it("rejects bad colours and photo sources", () => {
    const content = structuredClone(seed.content);
    content.dressCode.palette[0].color = "pink";
    content.photos.hero.src = "http://insecure.example/x.jpg";
    const result = invitationContentSchema.safeParse(content);
    expect(result.success).toBe(false);
    expect(result.error?.issues).toHaveLength(2);
  });

  it("fills sensible defaults for a minimal invitation", () => {
    const parsed = invitationContentSchema.parse({
      couple: { first: "Ada", second: "Obi" },
      date: "2027-06-12T10:00:00+01:00",
      city: "Lagos",
      events: [
        {
          label: "Ceremony",
          venue: "The Hall",
          address: "1 Road, Lagos",
          fullAddress: "The Hall, 1 Road, Lagos, Nigeria",
          start: "2027-06-12T10:00:00+01:00",
        },
      ],
    });
    expect(parsed.timeZone).toBe("Africa/Lagos");
    expect(parsed.gallery).toEqual([]);
    expect(parsed.requestLine).toMatch(/request the honour/);
  });
});

describe("dates are formatted in the invitation's time zone", () => {
  const iso = "2027-02-20T08:00:00+01:00";
  const tz = "Africa/Lagos";

  it("formats every date style", () => {
    expect(formatDateShort(iso, tz)).toBe("20 · 02 · 2027");
    expect(formatDateLong(iso, tz)).toBe("Saturday, 20 February 2027");
    expect(formatDateFooter(iso, tz, "Ibadan")).toBe("SATURDAY · 20 FEBRUARY 2027 · IBADAN");
    expect(formatDayMonth("2027-02-06T22:59:59+00:00", tz)).toBe("6 February");
  });

  it("formats times the way the old invitation did", () => {
    expect(formatTime(iso, tz)).toBe("8:00 AM");
    expect(formatTime("2027-02-20T12:00:00+01:00", tz)).toBe("12:00 PM");
    expect(formatTime("2027-02-20T17:30:00+01:00", tz)).toBe("5:30 PM");
  });

  it("does not shift the day for a late-evening UTC timestamp", () => {
    // 23:30 UTC on the 19th is 00:30 on the 20th in Lagos.
    expect(formatDateShort("2027-02-19T23:30:00Z", tz)).toBe("20 · 02 · 2027");
  });
});

describe("invitation view", () => {
  it("reproduces every text the old invitation showed", () => {
    const v = view();
    expect(v.couple.names).toBe("Simeon & Janet");
    expect(v.couple.monogram).toBe("S & J");
    expect(v.couple.initials).toBe("SJ");
    expect(v.dates.short).toBe("20 · 02 · 2027");
    expect(v.dates.long).toBe("Saturday, 20 February 2027");
    expect(v.dates.footer).toBe("SATURDAY · 20 FEBRUARY 2027 · IBADAN");
    expect(v.rsvp.by).toBe("6 February");
    expect(v.rsvp.byFull).toBe("6 February 2027");
    expect(v.events.map((e) => e.time)).toEqual(["8:00 AM", "11:00 AM", "12:00 PM"]);
  });

  it("derives the monogram when none is given", () => {
    const content = structuredClone(seed.content);
    delete content.couple.monogram;
    expect(view({ content }).couple.monogram).toBe("S & J");
  });

  it("takes the look from the template and the features from the package", () => {
    const v = view();
    expect(v.template.pageClass).toBe("invitation-velvet");
    expect(v.features.personalLinks).toBe(true);
    const royaltyLuxe = view({ template: "royalty", package: "luxe" });
    expect(royaltyLuxe.template.pageClass).toBe("invitation-royalty");
    expect(royaltyLuxe.template.envelopeTheme).toBe("modern-royalty");
    expect(royaltyLuxe.features.cinematicEntrance).toBe(true);
    expect(view({ template: "terracotta", package: "signature" }).template.pageClass).toBe(
      "invitation-terracotta",
    );
    const gardenEssential = view({ template: "garden", package: "essential" });
    expect(gardenEssential.features.gallery).toBe(false);
    // Essential never opens with the envelope
    expect(gardenEssential.features.cinematicEntrance).toBe(false);
  });

  it("reports an unknown template instead of throwing", () => {
    const result = buildInvitationView(record({ template: "emerald" }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("unknown_template");
  });

  it("handles invitations without an RSVP deadline", () => {
    const v = view({ rsvpDeadline: null });
    expect(v.rsvp.by).toBeNull();
    expect(v.rsvp.byFull).toBeNull();
  });

  it("is plain data that can be sent to the browser", () => {
    const v = view();
    expect(JSON.parse(JSON.stringify(v))).toEqual(v);
  });

  it("reports invalid content instead of throwing", () => {
    const result = buildInvitationView(record({ content: { couple: {} } }));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe("invalid_content");
      expect(result.issues?.length).toBeGreaterThan(0);
    }
  });

  it("reports an unknown package as an invalid record", () => {
    const result = buildInvitationView(record({ package: "platinum" }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("invalid_record");
  });
});

describe("packages and templates", () => {
  it("unlocks more with each package", () => {
    expect(featuresFor("essential")).toMatchObject({ story: false, personalLinks: false });
    expect(featuresFor("signature")).toMatchObject({ story: true, personalLinks: false });
    expect(featuresFor("luxe")).toMatchObject({ story: true, personalLinks: true });
  });

  it("knows each template by its database slug", () => {
    expect(templateFor("royalty")?.pageClass).toBe("invitation-royalty");
    expect(templateFor("terracotta")?.pageClass).toBe("invitation-terracotta");
    expect(templateFor("midnight")?.pageClass).toBe("invitation-midnight");
    expect(templateFor("ivory")).toBeNull();
    expect(templateFor("luxe")).toBeNull();
  });

  it("opens more templates with each package; Luxe gets them all", () => {
    expect(templatesFor("essential").map((t) => t.slug)).toEqual(["royalty", "garden"]);
    expect(templatesFor("signature").map((t) => t.slug)).toEqual([
      "royalty",
      "garden",
      "lace",
      "coast",
      "terracotta",
    ]);
    expect(templatesFor("luxe")).toHaveLength(7);
    expect(templateAllowed(TEMPLATES.velvet, "signature")).toBe(false);
  });

  it("matches the minimum packages in the database migrations", () => {
    const sql = readdirSync("supabase/migrations")
      .map((f) => readFileSync(`supabase/migrations/${f}`, "utf8"))
      .join("\n");
    for (const t of Object.values(TEMPLATES)) {
      expect(sql).toMatch(new RegExp(`\\('${t.slug}', '[^']+', '${t.minPackage}'`));
    }
  });

  it("gives every template a 3D envelope theme for Luxe", async () => {
    const { THEMES } = await import("@/features/guest/three/envelope/themes");
    for (const t of Object.values(TEMPLATES)) expect(THEMES[t.envelopeTheme]).toBeDefined();
  });
});

describe("calendar file", () => {
  it("escapes commas and semicolons (the old calendar did not)", () => {
    expect(escapeText("Richbam Junction, Oluyole; Ibadan")).toBe(
      "Richbam Junction\\, Oluyole\\; Ibadan",
    );
    const ics = buildIcs(view(), new Date("2026-12-01T00:00:00Z"));
    expect(ics).toContain("LOCATION:Richbam Junction\\, Alao-Akala Expressway");
    expect(ics).not.toMatch(/LOCATION:[^\r]*[^\\],/);
  });

  it("contains one event per ceremony with UTC times", () => {
    const ics = buildIcs(view(), new Date("2026-12-01T00:00:00Z"));
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(3);
    expect(ics).toContain("DTSTART:20270220T070000Z");
    expect(ics).toContain("DTEND:20270220T093000Z");
    expect(ics.split("\r\n").every((line) => new TextEncoder().encode(line).length <= 75)).toBe(
      true,
    );
  });

  it("folds long lines without breaking multi-byte characters", () => {
    const line = "SUMMARY:" + "é".repeat(60);
    const folded = fold(line);
    expect(folded.replace(/\r\n /g, "")).toBe(line);
    for (const part of folded.split("\r\n")) {
      expect(new TextEncoder().encode(part).length).toBeLessThanOrEqual(75);
    }
  });
});

describe("tiers", () => {
  it("Essential keeps to the essentials", () => {
    expect(featuresFor("essential")).toEqual({
      story: false,
      gallery: false,
      music: false,
      directions: false,
      dressCode: false,
      customMessages: false,
      opening: false,
      cinematicEntrance: false,
      personalLinks: false,
      saveTheDate: true,
      rsvp: true,
    });
  });

  it("Signature adds the story, gallery, music, directions, dress code and messages", () => {
    expect(featuresFor("signature")).toMatchObject({
      story: true,
      gallery: true,
      music: true,
      directions: true,
      dressCode: true,
      customMessages: true,
      opening: true,
      cinematicEntrance: false,
      personalLinks: false,
    });
  });

  it("only Luxe has the 3D envelope and personal guest links", () => {
    expect(featuresFor("luxe")).toMatchObject({ cinematicEntrance: true, personalLinks: true });
  });
});

describe("messages", () => {
  const withMessages = () => {
    const content = structuredClone(seed.content);
    content.messages = { welcome: "Come celebrate with us", thankYou: "With all our love" };
    return content;
  };

  it("uses the couple's own wording on Signature and Luxe", () => {
    const v = view({ package: "signature", content: withMessages() });
    expect(v.messages).toEqual({
      welcome: "Come celebrate with us",
      thankYou: "With all our love",
    });
  });

  it("falls back to the default wording on Essential", () => {
    const v = view({ package: "essential", content: withMessages() });
    expect(v.messages.welcome).toBe("An invitation awaits you");
    expect(v.messages.thankYou).toMatch(/Thank you for celebrating with us/);
  });

  it("uses the defaults when no wording is given", () => {
    expect(view({ package: "luxe" }).messages.welcome).toBe("An invitation awaits you");
  });
});

describe("add to calendar", () => {
  it("serves one ceremony when asked", () => {
    const ics = buildIcs(view(), new Date("2026-12-01T00:00:00Z"), { event: 1 });
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1);
    expect(ics).toContain("SUMMARY:Church wedding: Simeon & Janet");
    expect(ics).not.toContain("—");
  });

  it("prefills Google, Outlook, Office 365 and Yahoo", () => {
    const entry = calendarEntry(view(), 0);
    const google = new URL(calendarLink("google", entry));
    expect(google.host).toBe("calendar.google.com");
    expect(google.searchParams.get("dates")).toBe("20270220T070000Z/20270220T093000Z");
    expect(google.searchParams.get("location")).toContain("Richbam Junction");
    const outlook = new URL(calendarLink("outlook", entry));
    expect(outlook.host).toBe("outlook.live.com");
    expect(outlook.searchParams.get("startdt")).toBe("2027-02-20T07:00:00.000Z");
    expect(new URL(calendarLink("office365", entry)).host).toBe("outlook.office.com");
    const yahoo = new URL(calendarLink("yahoo", entry));
    expect(yahoo.searchParams.get("st")).toBe("20270220T070000Z");
  });

  it("covers the whole day without an event", () => {
    const entry = calendarEntry(view());
    expect(entry.start).toBe("2027-02-20T08:00:00+01:00");
    expect(entry.end).toBe("2027-02-20T17:00:00+01:00");
    expect(entry.details.split("\n").length).toBeGreaterThanOrEqual(3);
  });
});

describe("guest page rules", () => {
  it("shows at most 4 gallery photos on Signature and all of them on Luxe", () => {
    expect(view({ package: "signature" }).content.gallery).toHaveLength(4);
    expect(view({ package: "luxe" }).content.gallery).toHaveLength(seed.content.gallery.length);
  });

  it("draws the dress code palette from the design's colours", () => {
    const own = dressPalette("royalty", undefined);
    expect(own[0]).toEqual({ name: "Antique gold", color: SWATCHES.royalty[0]!.accent });
    const picked = dressPalette("royalty", { accent: "#1f4d3a", metal: "#b8933a" });
    expect(picked.map((c) => c.color)).toContain("#1f4d3a");
    expect(colourName("#1c2a4c")).toBe("Navy");
  });

  it("never repeats the hero portrait on the save-the-date page", () => {
    const content = structuredClone(view().content);
    content.saveTheDatePhoto = content.heroPhoto;
    const photo = saveTheDatePhoto(content);
    expect(photo?.src).not.toBe(content.photos[content.heroPhoto!]!.src);
  });
});
