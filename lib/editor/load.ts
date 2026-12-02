import "server-only";
import { cache } from "react";
import { requireUser } from "@/lib/auth/user";
import { PACKAGES, type PackageSlug } from "@/lib/invitation/schema";
import { buildInvitationView, type InvitationViewResult } from "@/lib/invitation/view";
import { sessionClient } from "@/lib/supabase/session";

export type EditableInvitation = {
  id: string;
  slug: string;
  template: string;
  package: PackageSlug;
  paidPackage: PackageSlug | null;
  status: "draft" | "published" | "archived";
  draft: Record<string, unknown>;
  rsvpDeadline: string | null;
  sharedSeatCap: number;
  updatedAt: string;
  publishedAt: string | null;
  expiresAt: string | null;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/**
 * One of the signed-in couple's invitations, for the editor. Row level
 * security returns nothing for someone else's id, so this doubles as the
 * ownership check. Null when it does not exist or is not theirs.
 */
export const getEditableInvitation = cache(
  async (id: string): Promise<EditableInvitation | null> => {
    if (!UUID.test(id)) return null;
    await requireUser(`/dashboard/${id}`);
    const supabase = await sessionClient();
    const { data, error } = await supabase
      .from("invitations")
      .select(
        "id, slug, template, package, paid_package, status, draft_content, rsvp_deadline, shared_seat_cap, updated_at, published_at, expires_at",
      )
      .eq("id", id)
      .maybeSingle();
    if (error) console.error("Editor: invitation failed to load:", error.message);
    if (!data || !(PACKAGES as readonly string[]).includes(data.package)) return null;
    return {
      id: data.id,
      slug: data.slug,
      template: data.template,
      package: data.package,
      paidPackage: data.paid_package,
      status: data.status,
      draft:
        data.draft_content &&
        typeof data.draft_content === "object" &&
        !Array.isArray(data.draft_content)
          ? (data.draft_content as Record<string, unknown>)
          : {},
      rsvpDeadline: data.rsvp_deadline,
      sharedSeatCap: data.shared_seat_cap,
      updatedAt: data.updated_at,
      publishedAt: data.published_at,
      expiresAt: data.expires_at,
    };
  },
);

/** The draft as guests would see it, or why it cannot be shown yet. */
export function draftView(inv: EditableInvitation): InvitationViewResult {
  return buildInvitationView({
    slug: inv.slug,
    template: inv.template,
    package: inv.package,
    content: inv.draft,
    rsvpDeadline: inv.rsvpDeadline,
    sharedSeatCap: inv.sharedSeatCap,
    updatedAt: inv.updatedAt,
  });
}
