import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Refresh the couple's Supabase session for one request (called from
 * proxy.ts). Returns who is signed in, judged from the session token alone
 * (an optimistic check: pages and actions check again, close to the data),
 * and the response to continue with, which carries any refreshed cookies.
 */
export async function refreshSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return { userId: null, response };

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list, headers) {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
        for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
      },
    },
  });

  // verifies the token (and refreshes it when it has expired)
  const { data } = await supabase.auth.getClaims();
  return { userId: data?.claims?.sub ?? null, response };
}

/** A redirect that keeps the cookies (and no-store headers) of `from`. */
export function redirectKeepingSession(target: URL, from: NextResponse) {
  const redirect = NextResponse.redirect(target);
  for (const cookie of from.cookies.getAll()) redirect.cookies.set(cookie);
  const cacheControl = from.headers.get("Cache-Control");
  if (cacheControl) redirect.headers.set("Cache-Control", cacheControl);
  return redirect;
}
