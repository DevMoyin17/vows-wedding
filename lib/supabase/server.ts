import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "./database.types";

/**
 * Server-only Supabase client for the guest API.
 *
 * It uses the public anon/publishable key: guests reach the database only
 * through the SECURITY DEFINER functions (get_invitation, get_guest,
 * submit_rsvp_*), never through tables. No session is stored.
 */
let client: SupabaseClient<Database> | null = null;

export function guestApi(): SupabaseClient<Database> {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error(
      "Supabase is not configured: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    );
  }
  client = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return client;
}

/** The published invitation as returned by get_invitation, or null if there is none. */
export async function fetchInvitation(slug: string): Promise<Json | null> {
  const { data, error } = await guestApi().rpc("get_invitation", { p_slug: slug });
  if (error) throw new Error(`get_invitation failed: ${error.message}`);
  return data ?? null;
}

/** The guest behind a personal link token, or null if the token is not valid. */
export async function fetchGuest(slug: string, token: string): Promise<Json | null> {
  const { data, error } = await guestApi().rpc("get_guest", { p_slug: slug, p_token: token });
  if (error) throw new Error(`get_guest failed: ${error.message}`);
  return data ?? null;
}
