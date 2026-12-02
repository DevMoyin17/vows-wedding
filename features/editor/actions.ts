"use server";

import { refresh } from "next/cache";
import { getEditableInvitation } from "@/lib/editor/load";
import { applyChange, parseSection, type Fields } from "@/lib/editor/parse";
import { packageFor, sectionDef, sectionUnlocked } from "@/lib/editor/sections";
import { sessionClient } from "@/lib/supabase/session";

export type SaveState = {
  ok?: boolean;
  /** Changes since the last save, so the preview knows to reload. */
  savedAt?: number;
  error?: string;
  fields?: Record<string, string>;
};

const PACKAGE_NAMES = { essential: "Essential", signature: "Signature", luxe: "Luxe" } as const;

/**
 * Save one section of the couple's draft. The live invitation never changes
 * here; "Publish changes" (step 7) copies the draft. Ownership comes from
 * row level security; the package check is repeated here and in the database.
 */
export async function saveSection(
  id: string,
  key: string,
  _prev: SaveState,
  data: FormData,
): Promise<SaveState> {
  const inv = await getEditableInvitation(id);
  if (!inv) return { error: "We couldn't find this invitation." };

  const section = sectionDef(key);
  if (!section) return { error: "Unknown section." };
  if (!sectionUnlocked(section, inv.package)) {
    const needed = section.feature
      ? PACKAGE_NAMES[packageFor(section.feature)]
      : "a higher package";
    return { error: `${section.title} is part of ${needed}. Upgrade to add it.` };
  }

  const fields: Fields = {};
  for (const [k, v] of data.entries()) if (typeof v === "string") fields[k] = v;

  const parsed = parseSection(section.key, fields, { package: inv.package, draft: inv.draft });
  if (!parsed.ok)
    return { fields: parsed.fields, error: parsed.error ?? "Check the highlighted fields." };

  const supabase = await sessionClient();
  const { error } = await supabase
    .from("invitations")
    .update({
      draft_content: applyChange(inv.draft, parsed.change) as never,
      ...parsed.change.columns,
    })
    .eq("id", inv.id);

  if (error) {
    console.error("Saving a section failed:", error.code, error.message);
    if (error.message === "template_not_in_package") {
      return { fields: { template: "That design needs a higher package" } };
    }
    return { error: "We couldn't save. Please try again." };
  }
  // the checklist and progress on the page reflect the save
  refresh();
  return { ok: true, savedAt: Date.now() };
}
