import "server-only";
import { getCheckout } from "./bachs";
import { after } from "next/server";
import { sendReceipt } from "@/lib/mail/notify";
import { adminClient } from "@/lib/supabase/admin";

export type ConfirmResult =
  | { status: "paid"; invitationId: string | null; slug: string | null; published: boolean }
  | { status: "pending"; invitationId: string | null }
  | { status: "failed"; invitationId: string | null; reason: string }
  | { status: "unknown" };

/**
 * Settle an order by asking Bachs about its checkout session. Used by the
 * page couples return to after paying and by the payment webhook, so a
 * payment counts as soon as either sees it. Never trusts what the browser or
 * the webhook body claim: the amount and currency come from Bachs and must
 * match the order (checked again in public.complete_order).
 */
export async function confirmOrder(orderId: string): Promise<ConfirmResult> {
  if (!/^[0-9a-f-]{36}$/.test(orderId)) return { status: "unknown" };
  const db = adminClient();
  const { data: order } = await db
    .from("orders")
    .select("id, status, provider_reference, amount_kobo, currency, invitation_id")
    .eq("id", orderId)
    .maybeSingle();
  if (!order) return { status: "unknown" };

  const slugOf = async () => {
    if (!order.invitation_id) return null;
    const { data } = await db
      .from("invitations")
      .select("slug")
      .eq("id", order.invitation_id)
      .maybeSingle();
    return data?.slug ?? null;
  };

  if (order.status === "paid") {
    return {
      status: "paid",
      invitationId: order.invitation_id,
      slug: await slugOf(),
      published: false,
    };
  }
  if (!order.provider_reference) return { status: "pending", invitationId: order.invitation_id };

  const checkout = await getCheckout(order.provider_reference);
  if (checkout.orderId && checkout.orderId !== order.id) {
    return { status: "failed", invitationId: order.invitation_id, reason: "order_mismatch" };
  }
  if (!checkout.paid) return { status: "pending", invitationId: order.invitation_id };

  const { data, error } = await db.rpc("complete_order", {
    p_order: order.id,
    p_provider_reference: checkout.checkoutId,
    p_amount_kobo: checkout.paidKobo ?? 0,
    p_currency: checkout.currency,
    p_payload: checkout.raw as never,
  });
  if (error) throw new Error(`complete_order failed: ${error.message}`);
  const result = (data ?? {}) as { status?: string; published?: boolean; reason?: string };
  if (result.status !== "paid") {
    return {
      status: "failed",
      invitationId: order.invitation_id,
      reason: result.reason ?? "rejected",
    };
  }
  // first time this order is settled: send the receipt (and "you're live")
  const published = Boolean(result.published);
  after(() => sendReceipt(order.id, published));
  return {
    status: "paid",
    invitationId: order.invitation_id,
    slug: await slugOf(),
    published,
  };
}
