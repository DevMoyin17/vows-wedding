import { describe, expect, it } from "vitest";
import { parseInvitationPath, sectionExists, SLUG_PATTERN } from "@/lib/invitation/routing";

describe("invitation paths", () => {
  it("parses the slug and section segments", () => {
    expect(parseInvitationPath("/i/simeon-janet")).toEqual({ slug: "simeon-janet", segments: [] });
    expect(parseInvitationPath("/i/simeon-janet/rsvp/")).toEqual({
      slug: "simeon-janet",
      segments: ["rsvp"],
    });
    expect(parseInvitationPath("/i/Simeon-Janet")?.slug).toBe("simeon-janet");
  });

  it("rejects non-invitation and malformed paths", () => {
    expect(parseInvitationPath("/i")).toBeNull();
    expect(parseInvitationPath("/admin")).toBeNull();
    expect(parseInvitationPath("/i/%E0%A4%A")).toBeNull();
  });

  it("validates slugs", () => {
    expect(SLUG_PATTERN.test("simeon-janet")).toBe(true);
    expect(SLUG_PATTERN.test("simeon--janet")).toBe(false);
    expect(SLUG_PATTERN.test("../etc")).toBe(false);
  });
});

describe("sections that exist", () => {
  it("accepts the envelope and every section on Luxe", () => {
    expect(sectionExists([], "luxe")).toBe(true);
    for (const s of [
      "the-couple",
      "save-the-date",
      "our-story",
      "wedding-details",
      "photographs",
      "rsvp",
      "with-love",
    ]) {
      expect(sectionExists([s], "luxe")).toBe(true);
    }
  });

  it("rejects unknown, nested and excluded sections", () => {
    expect(sectionExists(["nope"], "luxe")).toBe(false);
    expect(sectionExists(["rsvp", "extra"], "luxe")).toBe(false);
    expect(sectionExists(["our-story"], "essential")).toBe(false);
    expect(sectionExists(["photographs"], "essential")).toBe(false);
    expect(sectionExists(["rsvp"], "essential")).toBe(true);
  });
});
