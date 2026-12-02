import "server-only";
import { koboToNaira, nairaToKobo } from "./signature";

/**
 * The Bachs API (bachs.io): checkout sessions for "Go live".
 *
 * Confirmed against the sandbox (2026-12-02):
 *   POST /v1/checkout-sessions  { pricing: { amount: "10000.00", currency }, customer,
 *                                 reference, metadata, success_url, cancel_url }
 *        → 201 { checkout_id, checkout_url, status, amount, currency, expires_at, … }
 *   GET  /v1/checkout-sessions/{id}
 *        → { status, payment_status, amount, currency, charge: { payment_id, status,
 *            amount_paid, amount_remaining, meta, … } }
 * Return URLs must be public (localhost is refused).
 */
const SANDBOX = "https://sandbox-api.bachs.io";
const LIVE = "https://api.bachs.io";

function config() {
  const key = process.env.BACHS_SECRET_KEY?.trim();
  if (!key) throw new Error("Payments are not configured: set BACHS_SECRET_KEY.");
  return { key, base: key.startsWith("sk_sandbox_") ? SANDBOX : LIVE };
}

async function call<T>(
  path: string,
  init: RequestInit & { idempotencyKey?: string } = {},
): Promise<T> {
  const { key, base } = config();
  const headers: Record<string, string> = {
    Authorization: `Bearer ${key}`,
    Accept: "application/json",
  };
  if (init.body) headers["Content-Type"] = "application/json";
  if (init.idempotencyKey) headers["Idempotency-Key"] = init.idempotencyKey;

  const res = await fetch(`${base}${path}`, {
    ...init,
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  const text = await res.text();
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    // not JSON; reported below
  }
  if (!res.ok) {
    const detail = (json as { detail?: string; error_code?: string } | null) ?? {};
    throw new BachsError(
      res.status,
      detail.error_code ?? "HTTP_ERROR",
      detail.detail ?? text.slice(0, 200),
    );
  }
  return json as T;
}

export class BachsError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    detail: string,
  ) {
    super(`Bachs ${status} ${code}: ${detail}`);
  }
}

export type Checkout = { checkoutId: string; checkoutUrl: string };

export async function createCheckout(input: {
  orderId: string;
  invitationId: string;
  amountKobo: number;
  email: string;
  name?: string | null;
  description: string;
  successUrl: string;
  cancelUrl: string;
}): Promise<Checkout> {
  const res = await call<{ checkout_id: string; checkout_url: string }>("/v1/checkout-sessions", {
    method: "POST",
    idempotencyKey: `vows-order-${input.orderId}`,
    body: JSON.stringify({
      pricing: { amount: koboToNaira(input.amountKobo), currency: "NGN" },
      customer: { email: input.email, ...(input.name ? { name: input.name } : {}) },
      reference: `vows-${input.orderId}`,
      metadata: {
        order_id: input.orderId,
        invitation_id: input.invitationId,
        description: input.description,
      },
      success_url: input.successUrl,
      cancel_url: input.cancelUrl,
    }),
  });
  if (!res?.checkout_id || !res.checkout_url)
    throw new BachsError(502, "BAD_RESPONSE", "no checkout");
  return { checkoutId: res.checkout_id, checkoutUrl: res.checkout_url };
}

export type CheckoutState = {
  checkoutId: string;
  /** Fully paid: what was paid covers the amount asked. */
  paid: boolean;
  amountKobo: number | null;
  paidKobo: number | null;
  currency: string;
  orderId: string | null;
  raw: unknown;
};

/** Ask Bachs whether a checkout session has been paid (the source of truth). */
export async function getCheckout(checkoutId: string): Promise<CheckoutState> {
  if (!/^[A-Za-z0-9_-]{6,120}$/.test(checkoutId)) throw new BachsError(400, "BAD_ID", checkoutId);
  const res = await call<{
    checkout_id: string;
    status?: string;
    payment_status?: string;
    amount?: string;
    currency?: string;
    metadata?: Record<string, unknown>;
    charge?: {
      status?: string;
      amount?: string;
      amount_paid?: string;
      amount_remaining?: string;
      meta?: Record<string, unknown>;
    };
  }>(`/v1/checkout-sessions/${checkoutId}`);

  const amount = nairaToKobo(res.amount ?? res.charge?.amount);
  const paidAmount = nairaToKobo(res.charge?.amount_paid);
  const remaining = nairaToKobo(res.charge?.amount_remaining);
  const settled = [res.payment_status, res.charge?.status, res.status].some((s) =>
    /^(succeeded|paid|completed|complete|success)$/i.test(s ?? ""),
  );
  const paid =
    amount !== null &&
    paidAmount !== null &&
    paidAmount >= amount &&
    (remaining === null || remaining === 0) &&
    (settled || paidAmount > 0);

  const meta = res.charge?.meta ?? res.metadata ?? {};
  return {
    checkoutId: res.checkout_id,
    paid,
    amountKobo: amount,
    paidKobo: paidAmount,
    currency: (res.currency ?? "NGN").toUpperCase(),
    orderId: typeof meta.order_id === "string" ? meta.order_id : null,
    raw: res,
  };
}
