import { describe, expect, it } from "vitest";
import { invitationContentSchema } from "@/lib/invitation/schema";
import {
  initialDraft,
  onboardingSchema,
  parseOnboarding,
  slugify,
  slugSchema,
  suggestSlugs,
} from "@/lib/onboarding/schema";

const valid = {
  template: "terracotta",
  package: "signature",
  first: "Adé",
  second: "Tobi",
  date: "2027-03-06",
  slug: "ade-and-tobi",
};

describe("slugify", () => {
  it("makes a clean address from names", () => {
    expect(slugify("Adé Ọlá")).toBe("ade-ola");
    expect(slugify("  Ngozi & Emeka!! ")).toBe("ngozi-and-emeka");
    expect(slugify("---")).toBe("");
    expect(slugify("a".repeat(60))).toHaveLength(40);
  });
});

describe("address suggestions", () => {
  it("offers valid, distinct addresses from the names", () => {
    const ideas = suggestSlugs("Adé", "Tobi", "2027-03-06");
    expect(ideas[0]).toBe("ade-and-tobi");
    expect(ideas).toContain("ade-tobi-2027");
    expect(new Set(ideas).size).toBe(ideas.length);
    for (const s of ideas) expect(slugSchema.safeParse(s).success).toBe(true);
  });

  it("works without a date and gives nothing without names", () => {
    expect(suggestSlugs("Ada", "Tobi")).toContain("adatobi");
    expect(suggestSlugs("", "Tobi")).toEqual([]);
  });
});

describe("onboarding choices", () => {
  it("accepts a complete set and normalises the address", () => {
    const r = onboardingSchema.safeParse({ ...valid, slug: " Ade-And-Tobi " });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.slug).toBe("ade-and-tobi");
  });

  it("allows an undecided date", () => {
    expect(onboardingSchema.safeParse({ ...valid, date: "" }).success).toBe(true);
  });

  it("refuses unknown templates, packages and bad addresses", () => {
    expect(onboardingSchema.safeParse({ ...valid, template: "emerald" }).success).toBe(false);
    expect(onboardingSchema.safeParse({ ...valid, package: "platinum" }).success).toBe(false);
    expect(onboardingSchema.safeParse({ ...valid, slug: "ab" }).success).toBe(false);
    expect(onboardingSchema.safeParse({ ...valid, slug: "ade--tobi" }).success).toBe(false);
  });

  it("reads choices back from a cookie or metadata, and ignores junk", () => {
    expect(parseOnboarding(JSON.stringify(valid))?.slug).toBe("ade-and-tobi");
    expect(parseOnboarding(valid)?.package).toBe("signature");
    expect(parseOnboarding("{not json")).toBeNull();
    expect(parseOnboarding(null)).toBeNull();
    expect(parseOnboarding({ ...valid, package: "free" })).toBeNull();
  });
});

describe("the first draft", () => {
  it("holds the names and a date that stays on the chosen day in Lagos", () => {
    const draft = initialDraft(onboardingSchema.parse(valid));
    expect(draft.couple).toEqual({ first: "Adé", second: "Tobi" });
    expect(draft.date).toBe("2027-03-06T12:00:00+01:00");
    // a draft is incomplete on purpose: going live requires the full schema
    expect(invitationContentSchema.safeParse(draft).success).toBe(false);
  });

  it("leaves the date out when it is not decided", () => {
    expect("date" in initialDraft(onboardingSchema.parse({ ...valid, date: "" }))).toBe(false);
  });
});
