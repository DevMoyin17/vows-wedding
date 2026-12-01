import { describe, expect, it } from "vitest";
import { normalizePhone, whatsappLink } from "@/lib/phone";

// Same cases as supabase/tests/guest_api.test.sql, so the two stay in sync.
describe("normalizePhone", () => {
  it.each([
    ["08031234567", "+2348031234567"],
    ["+234 803 123 4567", "+2348031234567"],
    ["2348031234567", "+2348031234567"],
    ["8031234567", "+2348031234567"],
    ["0803-123-4567", "+2348031234567"],
    ["00447911123456", "+447911123456"],
    ["+447911123456", "+447911123456"],
  ])("%s → %s", (input, expected) => {
    expect(normalizePhone(input)).toBe(expected);
  });

  it.each(["12345", "hello", "", "+23480312345", null, undefined])("rejects %s", (input) => {
    expect(normalizePhone(input)).toBeNull();
  });
});

describe("whatsappLink", () => {
  it("builds a wa.me link with an encoded message", () => {
    expect(whatsappLink("+2349035517399")).toBe("https://wa.me/2349035517399");
    expect(whatsappLink("+2349035517399", "Hi & bye")).toBe(
      "https://wa.me/2349035517399?text=Hi%20%26%20bye",
    );
  });
});
