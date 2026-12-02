import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Bachs webhook signatures (as used by the open-source Bachs integrations;
 * confirm against the Bachs dashboard when the webhook is set up):
 *
 *   X-Bachs-Signature-V2: t=<unix seconds>,v1=<hex>[,v1=<hex>]
 *   legacy:  X-Bachs-Timestamp: <unix>  +  X-Bachs-Signature: <hex>
 *
 * The signature is HMAC-SHA256(secret, "<t>.<raw body>") in lowercase hex.
 * Several v1 values may be sent while a secret is being rotated. Deliveries
 * more than five minutes from our clock are refused.
 */
export const TOLERANCE_SECONDS = 300;

export type SignatureHeaders = {
  v2?: string | null;
  timestamp?: string | null;
  signature?: string | null;
};

function sign(secret: string, timestamp: string, body: string): string {
  return createHmac("sha256", secret).update(`${timestamp}.${body}`, "utf8").digest("hex");
}

function sameHex(a: string, b: string): boolean {
  if (!/^[0-9a-f]+$/i.test(a) || a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a.toLowerCase(), "hex"), Buffer.from(b, "hex"));
}

export function verifySignature(
  body: string,
  headers: SignatureHeaders,
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): boolean {
  if (!secret) return false;

  let timestamp: string | undefined;
  let candidates: string[] = [];

  if (headers.v2) {
    for (const part of headers.v2.split(",")) {
      const [k, v] = part.split("=", 2).map((s) => s?.trim());
      if (k === "t" && v) timestamp = v;
      if (k === "v1" && v) candidates.push(v);
    }
  } else if (headers.timestamp && headers.signature) {
    timestamp = headers.timestamp.trim();
    candidates = [headers.signature.trim()];
  }

  if (!timestamp || !/^\d{1,12}$/.test(timestamp) || candidates.length === 0) return false;
  if (Math.abs(nowSeconds - Number(timestamp)) > TOLERANCE_SECONDS) return false;

  const expected = sign(secret, timestamp, body);
  return candidates.some((c) => sameHex(c, expected));
}

/** "35000.00" (naira, as Bachs sends money) → 3500000 kobo. Null when not a money string. */
export function nairaToKobo(value: unknown): number | null {
  const s = typeof value === "number" ? value.toFixed(2) : String(value ?? "").trim();
  const m = s.match(/^(\d{1,12})(?:\.(\d{1,2}))?$/);
  if (!m) return null;
  return Number(m[1]) * 100 + Number((m[2] ?? "0").padEnd(2, "0"));
}

/** 3500000 kobo → "35000.00" (how Bachs takes money). */
export function koboToNaira(kobo: number): string {
  return `${Math.floor(kobo / 100)}.${String(kobo % 100).padStart(2, "0")}`;
}

/** For tests and local tooling: the v2 header Bachs would send. */
export function signForTest(secret: string, body: string, timestamp: number): string {
  return `t=${timestamp},v1=${sign(secret, String(timestamp), body)}`;
}
