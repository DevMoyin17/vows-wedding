import { describe, expect, it } from "vitest";
import { DEMO_SLUG, SITE_NAME } from "@/lib/site";

describe("site constants", () => {
  it("names the product and the demo invitation", () => {
    expect(SITE_NAME).toBe("VOWS");
    expect(DEMO_SLUG).toMatch(/^[a-z0-9-]+$/);
  });
});
