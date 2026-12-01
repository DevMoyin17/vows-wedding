import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { fetchInvitation } from "@/lib/supabase/server";
import { SLUG_PATTERN } from "./routing";
import { buildInvitationView, type InvitationView } from "./view";

/**
 * The published invitation for a slug, shared by every guest and by the
 * preview image. Cached and tagged `invitation:<slug>` so an admin edit can
 * refresh it with revalidateTag. Null when there is no published invitation
 * or its content is invalid.
 */
export async function getInvitationView(slug: string): Promise<InvitationView | null> {
  "use cache";
  cacheTag(`invitation:${slug}`);
  cacheLife("hours");

  if (!SLUG_PATTERN.test(slug)) return null;
  const record = await fetchInvitation(slug);
  if (!record) return null;

  const result = buildInvitationView(record);
  if (!result.ok) {
    console.error(`Invitation "${slug}" cannot be rendered (${result.error}):`, result.issues);
    return null;
  }
  return result.view;
}
