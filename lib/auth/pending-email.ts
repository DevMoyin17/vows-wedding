import "server-only";
import { cookies } from "next/headers";

/** Which address is waiting for its verification email (for "send again"). */
const COOKIE = "vows_pending_email";

export async function rememberPendingEmail(email: string) {
  (await cookies()).set(COOKIE, email, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60,
  });
}

export async function pendingEmail(): Promise<string | null> {
  return (await cookies()).get(COOKIE)?.value ?? null;
}
