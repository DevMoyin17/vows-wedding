"use server";

import { refresh } from "next/cache";
import { getEditableInvitation } from "@/lib/editor/load";
import { sessionClient } from "@/lib/supabase/session";

export type ShareResult = { token?: string; error?: string };

/** Turn on the private preview link (the same link each time until it is switched off). */
export async function sharePreview(id: string): Promise<ShareResult> {
  const inv = await getEditableInvitation(id);
  if (!inv) return { error: "We couldn't find this invitation." };
  const supabase = await sessionClient();
  const { data, error } = await supabase.rpc("share_preview", { p_invitation: inv.id });
  if (error || !data) return { error: "We couldn't create the link. Please try again." };
  refresh();
  return { token: data };
}

/** Switch the link off; anyone holding it sees "not found" from now on. */
export async function stopSharingPreview(id: string): Promise<ShareResult> {
  const inv = await getEditableInvitation(id);
  if (!inv) return { error: "We couldn't find this invitation." };
  const supabase = await sessionClient();
  const { error } = await supabase.rpc("stop_sharing_preview", { p_invitation: inv.id });
  if (error) return { error: "We couldn't switch the link off. Please try again." };
  refresh();
  return {};
}
