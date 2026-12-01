import { describe, expect, it } from "vitest";
import { featuresFor } from "@/lib/invitation/packages";
import {
  invitationBase,
  pathFor,
  sceneFromPath,
  sceneFromSegment,
} from "@/features/guest/lib/routes";
import { buildSections, mainSections, sectionFor } from "@/features/guest/lib/sections";

const base = invitationBase("simeon-janet");

describe("invitation routes", () => {
  it("builds clean section paths", () => {
    expect(base).toBe("/i/simeon-janet");
    expect(pathFor(1, base)).toBe("/i/simeon-janet");
    expect(pathFor(4, base)).toBe("/i/simeon-janet/our-story");
    expect(pathFor(8, base)).toBe("/i/simeon-janet/rsvp");
  });

  it("reads the scene from a path", () => {
    expect(sceneFromPath("/i/simeon-janet", base)).toBe(1);
    expect(sceneFromPath("/i/simeon-janet/", base)).toBe(1);
    expect(sceneFromPath("/i/simeon-janet/wedding-details", base)).toBe(6);
    expect(sceneFromPath("/i/simeon-janet/with-love/", base)).toBe(9);
    expect(sceneFromPath("/i/simeon-janet/unknown", base)).toBe(1);
    expect(sceneFromPath("/i/other-couple/rsvp", base)).toBe(1);
  });

  it("does not throw on malformed percent-encoding (the old router did)", () => {
    expect(() => sceneFromPath("/i/simeon-janet/%E0%A4%A", base)).not.toThrow();
  });

  it("maps section segments", () => {
    expect(sceneFromSegment(undefined)).toBe(1);
    expect(sceneFromSegment("photographs")).toBe(7);
    expect(sceneFromSegment("nope")).toBe(1);
  });
});

describe("sections follow the package", () => {
  it("includes every section on Luxe", () => {
    const sections = buildSections(featuresFor("luxe"), "20 · 02 · 2027");
    expect(sections.map((s) => s.n)).toEqual([1, 2, 3, 4, 6, 7, 8, 9]);
    expect(sectionFor(sections, 3)?.note).toBe("20 · 02 · 2027");
    expect(mainSections(sections)[0]?.n).toBe(2);
  });

  it("drops the story and gallery on Essential", () => {
    const sections = buildSections(featuresFor("essential"), "x");
    expect(sections.map((s) => s.n)).toEqual([1, 2, 3, 6, 8, 9]);
    expect(sectionFor(sections, 4)).toBeUndefined();
  });
});
