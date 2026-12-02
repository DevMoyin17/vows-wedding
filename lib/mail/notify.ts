import "server-only";
import { formatNaira } from "@/lib/catalogue";
import { invitationUrl } from "@/lib/invitation/hosts";
import { SITE_URL } from "@/lib/site";
import { adminClient, adminConfigured } from "@/lib/supabase/admin";
import { sendMail } from "./send";
import { receiptEmail, replyEmail, welcomeEmail } from "./templates";

/**
 * Emails triggered by something that just happened. Each is sent after the
 * response (next/server `after`) by the caller, never throws, and is skipped
 * quietly when the couple's address can't be looked up (no service key yet).
 */

const site = SITE_URL.replace(/\/$/, "");
const PACKAGES: Record<string, string> = {
  essential: "Essential",
  signature: "Signature",
  luxe: "Luxe",
};

const lagos = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Africa/Lagos",
  }).format(new Date(iso));

/** the invitation's couple: their email, name and the names on the invitation */
async function coupleOf(by: { slug?: string; id?: string }) {
  if (!adminConfigured()) return null;
  const db = adminClient();
  const q = db.from("invitations").select("id, slug, owner_id, draft_content, content");
  const { data: inv } = await (
    by.id ? q.eq("id", by.id) : q.eq("slug", by.slug ?? "")
  ).maybeSingle();
  if (!inv?.owner_id) return null;
  const { data: owner } = await db
    .from("profiles")
    .select("email, full_name")
    .eq("id", inv.owner_id)
    .maybeSingle();
  if (!owner?.email) return null;
  const content = (inv.content ?? inv.draft_content ?? {}) as {
    couple?: { first?: string; second?: string };
  };
  const names =
    content.couple?.first && content.couple?.second
      ? `${content.couple.first} & ${content.couple.second}`
      : (owner.full_name ?? "");
  return { inv, owner, names };
}

export async function sendWelcome(to: { email: string; name?: string | null }) {
  try {
    await sendMail(welcomeEmail({ to, name: to.name, dashboardUrl: `${site}/dashboard` }));
  } catch (e) {
    console.error("welcome email failed:", e);
  }
}

export async function sendReplyAlert(
  slug: string,
  reply: {
    name: string;
    choice: "accepts" | "declines";
    attendingCount: number;
    note: string | null;
  },
) {
  try {
    const c = await coupleOf({ slug });
    if (!c) return;
    await sendMail(
      replyEmail({
        to: { email: c.owner.email, name: c.owner.full_name },
        guest: reply.name,
        coming: reply.choice === "accepts",
        seats: reply.attendingCount,
        note: reply.note,
        repliesUrl: `${site}/dashboard/${c.inv.id}/guests`,
      }),
    );
  } catch (e) {
    console.error("reply email failed:", e);
  }
}

export async function sendReceipt(orderId: string, published: boolean) {
  try {
    if (!adminConfigured()) return;
    const db = adminClient();
    const { data: order } = await db
      .from("orders")
      .select("invitation_id, package, amount_kobo, provider_reference, paid_at")
      .eq("id", orderId)
      .maybeSingle();
    if (!order?.invitation_id) return;
    const c = await coupleOf({ id: order.invitation_id });
    if (!c) return;
    await sendMail(
      receiptEmail({
        to: { email: c.owner.email, name: c.owner.full_name },
        names: c.names || "Hello",
        packageName: PACKAGES[order.package] ?? order.package,
        amount: formatNaira(order.amount_kobo),
        reference: order.provider_reference,
        paidAt: lagos(order.paid_at ?? new Date().toISOString()),
        invitationUrl: invitationUrl(c.inv.slug),
        dashboardUrl: `${site}/dashboard/${c.inv.id}`,
        live: published,
      }),
    );
  } catch (e) {
    console.error("receipt email failed:", e);
  }
}
