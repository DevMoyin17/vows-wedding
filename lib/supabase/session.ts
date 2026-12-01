import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "./database.types";

function config() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error(
      "Supabase is not configured: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    );
  }
  return { url, key };
}

/**
 * Supabase client acting as the signed-in couple (or admin), from the session
 * cookies. Row level security decides what it can see and change.
 *
 * Create one per request. In Server Components cookies are read-only, so a
 * token refresh cannot be written back there; proxy.ts refreshes the session
 * before the page renders, so that never matters in practice. Server Actions
 * and Route Handlers can write cookies, and do.
 */
export async function sessionClient() {
  const { url, key } = config();
  const store = await cookies();
  return createServerClient<Database>(url, key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(list) {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // called from a Server Component: proxy.ts has refreshed the session already
        }
      },
    },
  });
}
