import "server-only";
import type { CurrentUser } from "@/lib/auth/user";
import { sessionClient } from "@/lib/supabase/session";
import { initialDraft, type Onboarding } from "./schema";

export type CreateDraftResult =
  { ok: true; id: string; slug: string } | { ok: false; error: "too_many_drafts" | "failed" };

/** The chosen address, then a few numbered alternatives if someone took it meanwhile. */
function candidates(slug: string): string[] {
  const base = slug.slice(0, 37).replace(/-+$/, "");
  return [slug, `${base}-2`, `${base}-3`, `${base}-4`, `${base}-5`];
}

/**
 * Create the couple's draft invitation from their onboarding choices, as the
 * couple (row level security and the invitation guard apply). Safe to call
 * twice: an invitation they already own at that address is returned as is.
 */
export async function createDraft(
  user: CurrentUser,
  choices: Onboarding,
): Promise<CreateDraftResult> {
  const supabase = await sessionClient();

  const existing = await supabase
    .from("invitations")
    .select("id, slug")
    .eq("owner_id", user.id)
    .eq("slug", choices.slug)
    .maybeSingle();
  if (existing.data) return { ok: true, ...existing.data };

  for (const slug of candidates(choices.slug)) {
    const { data, error } = await supabase
      .from("invitations")
      .insert({
        slug,
        template: choices.template,
        package: choices.package,
        owner_id: user.id,
        draft_content: initialDraft(choices),
      })
      .select("id, slug")
      .single();

    if (data) return { ok: true, ...data };

    // taken since the availability check (unique index or an old address): try the next one
    if (error?.code === "23505" || error?.message === "slug_taken") continue;
    if (error?.message === "too_many_drafts") return { ok: false, error: "too_many_drafts" };

    console.error("Creating a draft failed:", error?.code, error?.message);
    return { ok: false, error: "failed" };
  }
  return { ok: false, error: "failed" };
}
