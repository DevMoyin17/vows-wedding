"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./database.types";

let client: ReturnType<typeof createBrowserClient<Database>> | null = null;

/**
 * Supabase in the couple's browser, signed in with the same session cookies
 * as the server. Used only for uploads straight to Storage, where the
 * storage policies allow writes into their own invitations' folders.
 */
export function browserClient() {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Supabase is not configured.");
  client = createBrowserClient<Database>(url, key);
  return client;
}

export const MEDIA_BUCKET = "invitation-media";
