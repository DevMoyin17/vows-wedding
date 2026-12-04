import { describe, expect, it } from "vitest";
import { invitationUrl, slugFromHost } from "@/lib/invitation/hosts";

describe("invitation subdomains", () => {
  it("reads the slug from <slug>.<root>", () => {
    expect(slugFromHost("ada-and-tobi.vows.ng", "vows.ng")).toBe("ada-and-tobi");
    expect(slugFromHost("Ada-And-Tobi.VOWS.ng:443", "vows.ng")).toBe("ada-and-tobi");
    expect(slugFromHost("ada-and-tobi.vows.ng.", "vows.ng")).toBe("ada-and-tobi");
  });

  it("leaves the main site and platform names alone", () => {
    expect(slugFromHost("vows.ng", "vows.ng")).toBeNull();
    expect(slugFromHost("www.vows.ng", "vows.ng")).toBeNull();
    expect(slugFromHost("admin.vows.ng", "vows.ng")).toBeNull();
    expect(slugFromHost("localhost:3000", "vows.ng")).toBeNull();
    expect(slugFromHost("ada.vows.ng", null)).toBeNull();
  });

  it("refuses nested or malformed names and look-alike domains", () => {
    expect(slugFromHost("a.b.vows.ng", "vows.ng")).toBeNull();
    expect(slugFromHost("ada--tobi.vows.ng", "vows.ng")).toBeNull();
    expect(slugFromHost("ada.evilvows.ng", "vows.ng")).toBeNull();
    expect(slugFromHost("ada.vows.ng.evil.com", "vows.ng")).toBeNull();
  });

  it("builds the public address", () => {
    expect(invitationUrl("ada-and-tobi", "vows.ng")).toBe("https://ada-and-tobi.vows.ng");
    expect(invitationUrl("ada-and-tobi", null)).toMatch(/[a-z0-9]\/ada-and-tobi$/);
  });
});
