import "server-only";
import { connection } from "next/server";
import { buildInvitationView, type InvitationViewResult } from "@/lib/invitation/view";
import { sessionClient } from "@/lib/supabase/session";

const TOKEN = /^[a-f0-9]{32}$/;

/**
 * The draft behind a private preview link (/p/<token>), as guests would see
 * it. Anyone with the link may look; there is no sign-in. Null when the link
 * is unknown, switched off or the invitation is archived.
 */
export async function getSharedPreview(token: string): Promise<InvitationViewResult | null> {
  await connection(); // always the latest draft
  if (!TOKEN.test(token)) return null;
  const supabase = await sessionClient();
  const { data, error } = await supabase.rpc("preview_by_token", { p_token: token });
  if (error) console.error("Shared preview failed to load:", error.message);
  if (!data || typeof data !== "object") return null;
  return buildInvitationView(data);
}
