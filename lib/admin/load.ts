import "server-only";
import { requireAdmin } from "@/lib/auth/user";
import { sessionClient } from "@/lib/supabase/session";

/**
 * Reads for the admin board. Every function checks for an admin first; the
 * database's "… or admin" policies then return everything.
 */

export type Stats = {
  customers: number;
  customers30: number;
  invitations: number;
  drafts: number;
  live: number;
  archived: number;
  paidInvitations: number;
  orders: number;
  pendingOrders: number;
  revenueKobo: number;
  revenue30Kobo: number;
  refundedKobo: number;
  replies: number;
  byPackage: Record<string, number>;
  byTemplate: Record<string, number>;
  signupsByWeek: { week: string; n: number }[];
};

/** Text for an ilike search, without the characters PostgREST filters treat specially. */
export function searchTerm(q: unknown): string {
  return typeof q === "string"
    ? q
        .replace(/[%_,()*\\:"']/g, " ")
        .trim()
        .slice(0, 80)
    : "";
}

async function db() {
  await requireAdmin();
  return sessionClient();
}

export async function getStats(): Promise<Stats> {
  const supabase = await db();
  const { data, error } = await supabase.rpc("admin_stats");
  if (error) throw new Error(`admin_stats: ${error.message}`);
  return data as unknown as Stats;
}

export type CustomerRow = {
  id: string;
  email: string;
  fullName: string | null;
  role: "couple" | "admin";
  createdAt: string;
  invitations: number;
};

async function emailsFor(ids: string[]) {
  if (!ids.length) return new Map<string, string>();
  const supabase = await sessionClient();
  const { data } = await supabase.from("profiles").select("id, email").in("id", ids);
  return new Map((data ?? []).map((p) => [p.id, p.email]));
}

export async function listCustomers(q: string): Promise<CustomerRow[]> {
  const supabase = await db();
  let query = supabase
    .from("profiles")
    .select("id, email, full_name, role, created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  if (q) query = query.or(`email.ilike.%${q}%,full_name.ilike.%${q}%`);
  const { data } = await query;
  const ids = (data ?? []).map((p) => p.id);
  const { data: invs } = ids.length
    ? await supabase.from("invitations").select("owner_id").in("owner_id", ids)
    : { data: [] };
  const count = new Map<string, number>();
  for (const i of invs ?? []) {
    if (i.owner_id) count.set(i.owner_id, (count.get(i.owner_id) ?? 0) + 1);
  }
  return (data ?? []).map((p) => ({
    id: p.id,
    email: p.email,
    fullName: p.full_name,
    role: p.role,
    createdAt: p.created_at,
    invitations: count.get(p.id) ?? 0,
  }));
}

export type InvitationRow = {
  id: string;
  slug: string;
  template: string;
  package: "essential" | "signature" | "luxe";
  paidPackage: "essential" | "signature" | "luxe" | null;
  status: "draft" | "published" | "archived";
  ownerId: string | null;
  ownerEmail: string | null;
  createdAt: string;
  publishedAt: string | null;
  expiresAt: string | null;
};

const INVITATION_COLUMNS =
  "id, slug, template, package, paid_package, status, owner_id, created_at, published_at, expires_at";

type RawInvitation = {
  id: string;
  slug: string;
  template: string;
  package: InvitationRow["package"];
  paid_package: InvitationRow["paidPackage"];
  status: InvitationRow["status"];
  owner_id: string | null;
  created_at: string;
  published_at: string | null;
  expires_at: string | null;
};

function toInvitation(i: RawInvitation, emails: Map<string, string>): InvitationRow {
  return {
    id: i.id,
    slug: i.slug,
    template: i.template,
    package: i.package,
    paidPackage: i.paid_package,
    status: i.status,
    ownerId: i.owner_id,
    ownerEmail: i.owner_id ? (emails.get(i.owner_id) ?? null) : null,
    createdAt: i.created_at,
    publishedAt: i.published_at,
    expiresAt: i.expires_at,
  };
}

export async function listInvitations(filter: {
  q: string;
  status?: string;
  pkg?: string;
  owner?: string;
}): Promise<InvitationRow[]> {
  const supabase = await db();
  let query = supabase
    .from("invitations")
    .select(INVITATION_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(200);
  if (filter.q) query = query.ilike("slug", `%${filter.q}%`);
  if (filter.status === "draft" || filter.status === "published" || filter.status === "archived") {
    query = query.eq("status", filter.status);
  }
  if (filter.pkg === "essential" || filter.pkg === "signature" || filter.pkg === "luxe") {
    query = query.eq("package", filter.pkg);
  }
  if (filter.owner) query = query.eq("owner_id", filter.owner);
  const { data } = await query;
  const rows = (data ?? []) as RawInvitation[];
  const emails = await emailsFor([
    ...new Set(rows.flatMap((r) => (r.owner_id ? [r.owner_id] : []))),
  ]);
  return rows.map((r) => toInvitation(r, emails));
}

export type OrderRow = {
  id: string;
  invitationId: string | null;
  slug: string | null;
  userId: string | null;
  email: string | null;
  package: string;
  kind: string;
  amountKobo: number;
  status: "pending" | "paid" | "failed" | "cancelled" | "refunded";
  providerReference: string | null;
  createdAt: string;
  paidAt: string | null;
};

export async function listOrders(filter: { status?: string; invitation?: string; user?: string }) {
  const supabase = await db();
  let query = supabase
    .from("orders")
    .select(
      "id, invitation_id, user_id, package, kind, amount_kobo, status, provider_reference, created_at, paid_at",
    )
    .order("created_at", { ascending: false })
    .limit(200);
  const statuses = ["pending", "paid", "failed", "cancelled", "refunded"] as const;
  const status = statuses.find((s) => s === filter.status);
  if (status) query = query.eq("status", status);
  if (filter.invitation) query = query.eq("invitation_id", filter.invitation);
  if (filter.user) query = query.eq("user_id", filter.user);
  const { data } = await query;
  const rows = data ?? [];
  const emails = await emailsFor([...new Set(rows.flatMap((r) => (r.user_id ? [r.user_id] : [])))]);
  const invIds = [...new Set(rows.flatMap((r) => (r.invitation_id ? [r.invitation_id] : [])))];
  const { data: invs } = invIds.length
    ? await supabase.from("invitations").select("id, slug").in("id", invIds)
    : { data: [] };
  const slugs = new Map((invs ?? []).map((i) => [i.id, i.slug]));
  return rows.map((o): OrderRow => ({
    id: o.id,
    invitationId: o.invitation_id,
    slug: o.invitation_id ? (slugs.get(o.invitation_id) ?? null) : null,
    userId: o.user_id,
    email: o.user_id ? (emails.get(o.user_id) ?? null) : null,
    package: o.package,
    kind: o.kind,
    amountKobo: o.amount_kobo,
    status: o.status,
    providerReference: o.provider_reference,
    createdAt: o.created_at,
    paidAt: o.paid_at,
  }));
}

export async function getCustomer(id: string) {
  const supabase = await db();
  const { data } = await supabase
    .from("profiles")
    .select("id, email, full_name, role, created_at")
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  const [invitations, orders] = await Promise.all([
    listInvitations({ q: "", owner: id }),
    listOrders({ user: id }),
  ]);
  return {
    id: data.id,
    email: data.email,
    fullName: data.full_name,
    role: data.role,
    createdAt: data.created_at,
    invitations,
    orders,
  };
}

export type AuditRow = {
  id: number;
  actorEmail: string | null;
  action: string;
  invitationId: string | null;
  orderId: string | null;
  details: Record<string, unknown> | null;
  createdAt: string;
};

export async function listAudit(filter: { invitation?: string; limit?: number }) {
  const supabase = await db();
  let query = supabase
    .from("audit_log")
    .select("id, actor_id, action, invitation_id, order_id, details, created_at")
    .order("created_at", { ascending: false })
    .limit(filter.limit ?? 200);
  if (filter.invitation) query = query.eq("invitation_id", filter.invitation);
  const { data } = await query;
  const rows = data ?? [];
  const emails = await emailsFor([
    ...new Set(rows.flatMap((r) => (r.actor_id ? [r.actor_id] : []))),
  ]);
  return rows.map((a): AuditRow => ({
    id: a.id,
    actorEmail: a.actor_id ? (emails.get(a.actor_id) ?? null) : null,
    action: a.action,
    invitationId: a.invitation_id,
    orderId: a.order_id,
    details: (a.details as Record<string, unknown> | null) ?? null,
    createdAt: a.created_at,
  }));
}

export async function getInvitationAdmin(id: string) {
  const supabase = await db();
  const { data } = await supabase
    .from("invitations")
    .select(INVITATION_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  const emails = await emailsFor(data.owner_id ? [data.owner_id] : []);
  const [orders, audit, replies, guests] = await Promise.all([
    listOrders({ invitation: id }),
    listAudit({ invitation: id, limit: 50 }),
    supabase.from("rsvps").select("id", { count: "exact", head: true }).eq("invitation_id", id),
    supabase.from("guests").select("id", { count: "exact", head: true }).eq("invitation_id", id),
  ]);
  return {
    invitation: toInvitation(data as RawInvitation, emails),
    orders,
    audit,
    replies: replies.count ?? 0,
    guests: guests.count ?? 0,
  };
}

export async function listCatalogue() {
  const supabase = await db();
  const [templates, plans] = await Promise.all([
    supabase.from("templates").select("slug, name, min_package, active, sort").order("sort"),
    supabase.from("plans").select("package, price_kobo"),
  ]);
  return {
    templates: (templates.data ?? []).map((t) => ({
      slug: t.slug,
      name: t.name,
      minPackage: t.min_package,
      active: t.active,
    })),
    plans: (plans.data ?? []).map((p) => ({ package: p.package, priceKobo: p.price_kobo })),
  };
}

export async function listReserved(): Promise<string[]> {
  const supabase = await db();
  const { data } = await supabase.from("reserved_slugs").select("slug").order("slug");
  return (data ?? []).map((r) => r.slug);
}
