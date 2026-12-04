import { describe, expect, it } from "vitest";
import { readdirSync } from "node:fs";
import {
  parseInvitationPath,
  parseRootInvitationPath,
  sectionExists,
  SITE_PATHS,
  SLUG_PATTERN,
} from "@/lib/invitation/routing";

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

describe("addresses at the site root", () => {
  it("reads /<slug> and /<slug>/<section>", () => {
    expect(parseRootInvitationPath("/simeon-janet")).toEqual({
      slug: "simeon-janet",
      segments: [],
    });
    expect(parseRootInvitationPath("/Simeon-Janet/rsvp/")).toEqual({
      slug: "simeon-janet",
      segments: ["rsvp"],
    });
  });

  it("leaves the site's own pages alone", () => {
    for (const p of ["/", "/dashboard", "/signin", "/designs/luxe", "/i/x", "/rsvp", "/terms"]) {
      expect(parseRootInvitationPath(p)).toBeNull();
    }
    expect(parseRootInvitationPath("/favicon.ico")).toBeNull();
    expect(parseRootInvitationPath("/%E0%A4%A")).toBeNull();
  });

  it("reserves every top-level route in app/", () => {
    const groups = ["app", "app/(app)", "app/(site)", "app/(site)/(marketing)"];
    const routes = groups.flatMap((g) =>
      readdirSync(g, { withFileTypes: true })
        .filter((e) => e.isDirectory() && !/^[([_]/.test(e.name))
        .map((e) => e.name),
    );
    for (const r of routes) expect(SITE_PATHS.has(r), r).toBe(true);
  });
});
