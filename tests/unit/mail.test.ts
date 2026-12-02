import { describe, expect, it } from "vitest";
import { parseFrom } from "@/lib/mail/from";
import { esc, receiptEmail, replyEmail } from "@/lib/mail/templates";

describe("emails", () => {
  it("escapes anything a guest or couple typed", () => {
    expect(esc(`<b>"Ada" & 'Tobi'</b>`)).toBe(
      "&lt;b&gt;&quot;Ada&quot; &amp; &#39;Tobi&#39;&lt;/b&gt;",
    );
    const m = replyEmail({
      to: { email: "c@x.ng" },
      guest: "<script>x</script>",
      coming: true,
      seats: 2,
      note: "<img src=x onerror=alert(1)>",
      repliesUrl: "https://vows.ng/dashboard/1/guests",
    });
    expect(m.html).not.toContain("<script>");
    expect(m.html).not.toContain("<img src=x");
    expect(m.text).toContain("(2 seats)");
  });

  it("writes a receipt with the amount, package and the live address", () => {
    const m = receiptEmail({
      to: { email: "c@x.ng" },
      names: "Ada & Tobi",
      packageName: "Luxe",
      amount: "₦35,000",
      reference: "chk_123",
      paidAt: "2 December 2026",
      invitationUrl: "https://ada-and-tobi.vows.ng",
      dashboardUrl: "https://vows.ng/dashboard/1",
      live: true,
    });
    expect(m.subject).toBe("Your invitation is live");
    expect(m.text).toContain("Luxe package · ₦35,000");
    expect(m.text).toContain("ada-and-tobi.vows.ng");
    expect(m.text).toContain("Reference chk_123");
  });

  it("reads the sender", () => {
    expect(parseFrom("VOWS <hello@vows.ng>")).toEqual({ name: "VOWS", address: "hello@vows.ng" });
    expect(parseFrom("hello@vows.ng")).toEqual({ name: "VOWS", address: "hello@vows.ng" });
  });
});
