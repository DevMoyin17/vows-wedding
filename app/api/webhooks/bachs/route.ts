import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { confirmOrder } from "@/lib/payments/confirm";
import { verifySignature } from "@/lib/payments/signature";

/**
 * Bachs payment webhook (set up in the Bachs developer portal, pointing at
 * https://<site>/api/webhooks/bachs, with BACHS_WEBHOOK_SECRET = its whsec_…).
 *
 * The signature is checked on the raw body. The event is only a nudge: the
 * order is settled by asking Bachs about the checkout session
 * (confirmOrder), so a forged or replayed event can never mark anything paid.
 * 2xx = handled or ignored; 5xx asks Bachs to retry.
 */
export async function POST(request: NextRequest) {
  const secret = process.env.BACHS_WEBHOOK_SECRET?.trim() ?? "";
  const body = await request.text();
  const ok = verifySignature(
    body,
    {
      v2: request.headers.get("x-bachs-signature-v2"),
      timestamp: request.headers.get("x-bachs-timestamp"),
      signature: request.headers.get("x-bachs-signature"),
    },
    secret,
  );
  if (!ok) return new Response("invalid signature", { status: 401 });

  let event: { id?: string; type?: string; data?: Record<string, unknown> };
  try {
    event = JSON.parse(body);
  } catch {
    return new Response("bad json", { status: 400 });
  }

  const data = event.data ?? {};
  const meta = (data.metadata ?? data.meta ?? {}) as Record<string, unknown>;
  const reference = typeof data.reference === "string" ? data.reference : "";
  const orderId =
    (typeof meta.order_id === "string" && meta.order_id) ||
    (reference.startsWith("vows-") ? reference.slice(5) : "");

  // only payment outcomes matter; everything else is acknowledged
  if (!orderId || !/^(collection|checkout|charge)\./.test(event.type ?? "")) {
    return Response.json({ received: true, ignored: true });
  }

  try {
    const result = await confirmOrder(orderId);
    if (result.status === "paid" && result.slug) {
      revalidateTag(`invitation:${result.slug}`, { expire: 0 });
    }
    return Response.json({ received: true, status: result.status });
  } catch (e) {
    console.error("Bachs webhook failed:", event.id, e instanceof Error ? e.message : e);
    return new Response("retry", { status: 500 });
  }
}
