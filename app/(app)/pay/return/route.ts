import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { confirmOrder } from "@/lib/payments/confirm";

/**
 * Where Bachs sends the couple after paying (?order=<id>). The payment is
 * checked with Bachs here, so the invitation goes live straight away even if
 * the webhook arrives later (or never). Safe to load more than once.
 */
export async function GET(request: NextRequest) {
  const orderId = request.nextUrl.searchParams.get("order") ?? "";
  const to = (path: string) => NextResponse.redirect(new URL(path, request.url));

  try {
    const result = await confirmOrder(orderId);
    if (result.status === "paid") {
      if (result.slug) revalidateTag(`invitation:${result.slug}`, { expire: 0 });
      return to(result.invitationId ? `/dashboard/${result.invitationId}?paid=1` : "/dashboard");
    }
    if (result.status === "pending") {
      return to(
        result.invitationId ? `/dashboard/${result.invitationId}?payment=pending` : "/dashboard",
      );
    }
    if (result.status === "failed") {
      return to(
        result.invitationId ? `/dashboard/${result.invitationId}?payment=failed` : "/dashboard",
      );
    }
  } catch (e) {
    console.error("Confirming a payment failed:", e instanceof Error ? e.message : e);
  }
  return to("/dashboard?payment=check");
}
