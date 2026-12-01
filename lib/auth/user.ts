import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { sessionClient } from "@/lib/supabase/session";

/** The signed-in person, as the app needs them. Never the raw session. */
export type CurrentUser = {
  id: string;
  email: string;
  fullName: string | null;
  role: "couple" | "admin";
  emailVerified: boolean;
};

/**
 * Data access layer: who is signed in, checked with the Auth server (not just
 * the cookie). Once per request; null when nobody is signed in.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  // only at request time: Supabase checks the token against the clock
  await connection();
  const supabase = await sessionClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", data.user.id)
    .maybeSingle();

  return {
    id: data.user.id,
    email: data.user.email ?? "",
    fullName: profile?.full_name ?? null,
    role: profile?.role ?? "couple",
    emailVerified: Boolean(data.user.email_confirmed_at),
  };
});

/** The signed-in person, or a redirect to sign in (coming back to `next`). */
export async function requireUser(next = "/dashboard"): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/signin?next=${encodeURIComponent(next)}`);
  return user;
}

/** An admin, or a redirect: couples go to their dashboard. */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser("/admin");
  if (user.role !== "admin") redirect("/dashboard");
  return user;
}
