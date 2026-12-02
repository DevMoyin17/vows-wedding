"use server";

import { refresh, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth/user";
import { sessionClient } from "@/lib/supabase/session";

/**
 * Admin changes. Each calls an admin_* database function, which checks for
 * an admin again and writes the audit log.
 */
export type AdminState = { error?: string; message?: string };

const ERRORS: Record<string, string> = {
  forbidden: "Only admins can do that.",
  reason_required: "Write a short reason; it goes in the activity log.",
  not_publishable: "It can't go live: it has never been paid for or has no published content.",
  invitation_not_found: "That invitation no longer exists.",
  order_not_found: "That order no longer exists.",
  not_paid: "Only paid orders can be marked refunded.",
  invalid_price: "Enter a price between ₦100 and ₦1,000,000.",
  cannot_change_own_role: "You can't change your own role.",
  invalid_slug: "Use lowercase letters, numbers and single hyphens (up to 40).",
};

function fail(message: string | undefined): AdminState {
  return { error: (message && ERRORS[message]) || "That didn't work. Please try again." };
}

const text = (form: FormData, key: string) => {
  const v = form.get(key);
  return typeof v === "string" ? v.trim().slice(0, 500) : "";
};

async function invitationSlug(id: string) {
  const supabase = await sessionClient();
  const { data } = await supabase.from("invitations").select("slug").eq("id", id).maybeSingle();
  return data?.slug ?? null;
}

export async function setInvitationStatus(
  id: string,
  _prev: AdminState,
  form: FormData,
): Promise<AdminState> {
  await requireAdmin();
  const status = text(form, "status");
  if (status !== "draft" && status !== "published" && status !== "archived") {
    return { error: "Choose what to do." };
  }
  const supabase = await sessionClient();
  const { error } = await supabase.rpc("admin_set_invitation_status", {
    p_invitation: id,
    p_status: status,
    p_reason: text(form, "reason"),
  });
  if (error) return fail(error.message);
  const slug = await invitationSlug(id);
  if (slug) updateTag(`invitation:${slug}`);
  refresh();
  return {
    message:
      status === "draft"
        ? "Unpublished."
        : status === "archived"
          ? "Archived."
          : "It's live again.",
  };
}

export async function grantPackage(
  id: string,
  _prev: AdminState,
  form: FormData,
): Promise<AdminState> {
  await requireAdmin();
  const pkg = text(form, "package");
  if (pkg !== "essential" && pkg !== "signature" && pkg !== "luxe") {
    return { error: "Choose a package." };
  }
  const supabase = await sessionClient();
  const { error } = await supabase.rpc("admin_grant_package", {
    p_invitation: id,
    p_package: pkg,
    p_reason: text(form, "reason"),
  });
  if (error) return fail(error.message);
  const slug = await invitationSlug(id);
  if (slug) updateTag(`invitation:${slug}`);
  refresh();
  return { message: "Package given. The couple can go live without paying for it." };
}

export async function setExpiry(
  id: string,
  _prev: AdminState,
  form: FormData,
): Promise<AdminState> {
  await requireAdmin();
  const date = text(form, "date");
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "Choose a date." };
  const supabase = await sessionClient();
  const { error } = await supabase.rpc("admin_set_expiry", {
    p_invitation: id,
    // end of that day in Lagos; empty clears it (never archived)
    p_expires: (date ? `${date}T23:59:59+01:00` : null) as string,
    p_reason: text(form, "reason") || "admin",
  });
  if (error) return fail(error.message);
  refresh();
  return { message: date ? "Archive date changed." : "It will not be archived automatically." };
}

export async function markRefunded(
  orderId: string,
  _prev: AdminState,
  form: FormData,
): Promise<AdminState> {
  await requireAdmin();
  const supabase = await sessionClient();
  const { error } = await supabase.rpc("admin_mark_refunded", {
    p_order: orderId,
    p_note: text(form, "note"),
  });
  if (error) return fail(error.message);
  refresh();
  return { message: "Marked refunded." };
}

export async function setTemplate(
  slug: string,
  _prev: AdminState,
  form: FormData,
): Promise<AdminState> {
  await requireAdmin();
  const min = text(form, "min");
  if (min !== "essential" && min !== "signature" && min !== "luxe")
    return { error: "Choose a package." };
  const supabase = await sessionClient();
  const { error } = await supabase.rpc("admin_set_template", {
    p_slug: slug,
    p_active: form.get("active") === "on",
    p_min: min,
  });
  if (error) return fail(error.message);
  updateTag("catalogue");
  refresh();
  return { message: "Saved." };
}

export async function setPrice(
  pkg: string,
  _prev: AdminState,
  form: FormData,
): Promise<AdminState> {
  await requireAdmin();
  if (pkg !== "essential" && pkg !== "signature" && pkg !== "luxe")
    return { error: "Unknown package." };
  const naira = Number(text(form, "naira").replace(/[₦,\s]/g, ""));
  if (!Number.isFinite(naira)) return { error: "Enter a price in naira." };
  const supabase = await sessionClient();
  const { error } = await supabase.rpc("admin_set_price", {
    p_package: pkg,
    p_price_kobo: Math.round(naira * 100),
  });
  if (error) return fail(error.message);
  updateTag("catalogue");
  refresh();
  return { message: "Price saved. New payments use it straight away." };
}

export async function setRole(
  userId: string,
  _prev: AdminState,
  form: FormData,
): Promise<AdminState> {
  await requireAdmin();
  const role = text(form, "role");
  if (role !== "couple" && role !== "admin") return { error: "Choose a role." };
  const supabase = await sessionClient();
  const { error } = await supabase.rpc("admin_set_role", { p_user: userId, p_role: role });
  if (error) return fail(error.message);
  refresh();
  return { message: role === "admin" ? "Now an admin." : "Now a couple account." };
}

export async function reserveSlug(_prev: AdminState, form: FormData): Promise<AdminState> {
  await requireAdmin();
  const supabase = await sessionClient();
  const { error } = await supabase.rpc("admin_reserve_slug", {
    p_slug: text(form, "slug"),
    p_reserve: true,
  });
  if (error) return fail(error.message);
  refresh();
  return { message: "Reserved." };
}

export async function releaseSlug(slug: string): Promise<AdminState> {
  await requireAdmin();
  const supabase = await sessionClient();
  const { error } = await supabase.rpc("admin_reserve_slug", { p_slug: slug, p_reserve: false });
  if (error) return fail(error.message);
  refresh();
  return {};
}
