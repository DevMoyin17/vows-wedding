import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { koboToNaira, nairaToKobo, signForTest, verifySignature } from "@/lib/payments/signature";

const SECRET = "whsec_test_secret";
const BODY = JSON.stringify({
  id: "evt_1",
  type: "collection.succeeded",
  data: { amount: "35000.00" },
});
const NOW = 1_800_000_000;

describe("Bachs webhook signatures", () => {
  it("accepts a correctly signed delivery", () => {
    expect(verifySignature(BODY, { v2: signForTest(SECRET, BODY, NOW) }, SECRET, NOW)).toBe(true);
  });

  it("refuses a changed body, a wrong secret or no secret", () => {
    const header = { v2: signForTest(SECRET, BODY, NOW) };
    expect(verifySignature(BODY.replace("35000", "1"), header, SECRET, NOW)).toBe(false);
    expect(verifySignature(BODY, header, "whsec_other", NOW)).toBe(false);
    expect(verifySignature(BODY, header, "", NOW)).toBe(false);
  });

  it("refuses deliveries more than five minutes old or early", () => {
    const header = { v2: signForTest(SECRET, BODY, NOW) };
    expect(verifySignature(BODY, header, SECRET, NOW + 299)).toBe(true);
    expect(verifySignature(BODY, header, SECRET, NOW + 301)).toBe(false);
    expect(verifySignature(BODY, header, SECRET, NOW - 301)).toBe(false);
  });

  it("accepts any of several signatures during a secret rotation", () => {
    const good = signForTest(SECRET, BODY, NOW).split("v1=")[1];
    const header = { v2: `t=${NOW},v1=${"0".repeat(64)},v1=${good}` };
    expect(verifySignature(BODY, header, SECRET, NOW)).toBe(true);
  });

  it("supports the legacy timestamp + signature headers", () => {
    const sig = createHmac("sha256", SECRET).update(`${NOW}.${BODY}`).digest("hex");
    expect(verifySignature(BODY, { timestamp: String(NOW), signature: sig }, SECRET, NOW)).toBe(
      true,
    );
    expect(verifySignature(BODY, { timestamp: String(NOW), signature: "zz" }, SECRET, NOW)).toBe(
      false,
    );
  });

  it("refuses malformed headers", () => {
    expect(verifySignature(BODY, { v2: "nonsense" }, SECRET, NOW)).toBe(false);
    expect(verifySignature(BODY, { v2: `t=abc,v1=${"a".repeat(64)}` }, SECRET, NOW)).toBe(false);
    expect(verifySignature(BODY, {}, SECRET, NOW)).toBe(false);
  });
});

describe("money", () => {
  it("converts Bachs naira strings to kobo and back", () => {
    expect(nairaToKobo("35000.00")).toBe(3_500_000);
    expect(nairaToKobo("10000.5")).toBe(1_000_050);
    expect(nairaToKobo("20000")).toBe(2_000_000);
    expect(nairaToKobo(20000)).toBe(2_000_000);
    expect(nairaToKobo("-1")).toBeNull();
    expect(nairaToKobo("1,000.00")).toBeNull();
    expect(nairaToKobo(undefined)).toBeNull();
    expect(koboToNaira(3_500_000)).toBe("35000.00");
    expect(koboToNaira(1_000_050)).toBe("10000.50");
  });
});
