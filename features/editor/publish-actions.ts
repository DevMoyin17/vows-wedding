"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/user";
import { draftView, getEditableInvitation } from "@/lib/editor/load";
import { BachsError, createCheckout } from "@/lib/payments/bachs";
import { SITE_URL } from "@/lib/site";
import { sessionClient } from "@/lib/supabase/session";

export type PublishState = { error?: string };

const PACKAGE_NAMES = { essential: "Essential", signature: "Signature", luxe: "Luxe" } as const;

const PUBLISH_ERRORS: Record<string, string> = {
  payment_required: "Your package needs to be paid before it can go live.",
  draft_incomplete: "Add your date and at least one event before going live.",
  email_not_verified: "Please verify your email address first. Check your inbox for the link.",
  already_paid: "This package is already paid.",
  plan_unavailable: "This package can't be bought right now. Please contact us.",
};

/**
 * "Go live": pay with Bachs when the package is not paid yet, otherwise
 * publish straight away. Also "Publish changes" for a live invitation.
 */
export async function goLive(id: string): Promise<PublishState> {
  const inv = await getEditableInvitation(id);
  const user = await getCurrentUser();
  if (!inv || !user) return { error: "We couldn't find this invitation." };

  const view = draftView(inv);
  if (!view.ok) {
    return { error: "Some sections still need attention. Fill in the ones marked Needed first." };
  }

  const supabase = await sessionClient();
  const paid = inv.paidPackage !== null && rank(inv.paidPackage) >= rank(inv.package);

  if (paid) {
    const { error } = await supabase.rpc("publish_invitation", { p_invitation: inv.id });
    if (error)
      return { error: PUBLISH_ERRORS[error.message] ?? "We couldn't publish. Please try again." };
    updateTag(`invitation:${inv.slug}`);
    redirect(`/dashboard/${inv.id}?published=1`);
  }

  // not paid (or upgraded since): start a payment for the package
  const { data: order, error } = await supabase.rpc("create_order", { p_invitation: inv.id });
  if (error || !order) {
    return { error: PUBLISH_ERRORS[error?.message ?? ""] ?? "We couldn't start the payment." };
  }
  const o = order as {
    orderId: string;
    amountKobo: number;
    kind: string;
    package: keyof typeof PACKAGE_NAMES;
  };

  let checkoutUrl: string;
  try {
    const checkout = await createCheckout({
      orderId: o.orderId,
      invitationId: inv.id,
      amountKobo: o.amountKobo,
      email: user.email,
      name: user.fullName,
      description: `VOWS ${PACKAGE_NAMES[o.package]}${o.kind === "upgrade" ? " upgrade" : ""} · ${inv.slug}`,
      successUrl: `${SITE_URL}/pay/return?order=${o.orderId}`,
      cancelUrl: `${SITE_URL}/dashboard/${inv.id}?payment=cancelled`,
    });
    const { error: attachError } = await supabase.rpc("attach_checkout", {
      p_order: o.orderId,
      p_checkout: checkout.checkoutId,
    });
    if (attachError) throw new Error(attachError.message);
    checkoutUrl = checkout.checkoutUrl;
  } catch (e) {
    console.error("Starting a Bachs checkout failed:", e instanceof Error ? e.message : e);
    if (e instanceof BachsError && /publicly accessible/.test(e.message)) {
      return { error: "Payments need the site's public address (set NEXT_PUBLIC_SITE_URL)." };
    }
    return { error: "We couldn't open the payment page. Please try again in a moment." };
  }
  redirect(checkoutUrl);
}

function rank(p: "essential" | "signature" | "luxe") {
  return { essential: 0, signature: 1, luxe: 2 }[p];
}

/** Change the package before paying (or upgrade after): the difference is paid when going live. */
export async function changePackage(id: string, pkg: string): Promise<PublishState> {
  const inv = await getEditableInvitation(id);
  if (!inv) return { error: "We couldn't find this invitation." };
  if (pkg !== "essential" && pkg !== "signature" && pkg !== "luxe")
    return { error: "Unknown package." };
  const supabase = await sessionClient();
  const { error } = await supabase.from("invitations").update({ package: pkg }).eq("id", inv.id);
  if (error) {
    if (error.message === "package_below_paid")
      return { error: "You can't go below the package you paid for." };
    if (error.message === "template_not_in_package") {
      return { error: "Your design needs a higher package. Choose another design first." };
    }
    return { error: "We couldn't change the package." };
  }
  redirect(`/dashboard/${inv.id}`);
}
