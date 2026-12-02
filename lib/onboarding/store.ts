import "server-only";
import { cookies } from "next/headers";
import { parseOnboarding, type Onboarding } from "./schema";

/**
 * The couple's onboarding choices between "Create my invitation" and their
 * first sign-in (they may need to create an account and verify their email
 * in between). Also copied into their sign-up metadata, so the choices
 * survive when the verification link is opened on another device.
 */
const COOKIE = "vows_onboarding";

export async function saveOnboarding(choices: Onboarding) {
  (await cookies()).set(COOKIE, JSON.stringify(choices), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function readOnboarding(): Promise<Onboarding | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  return parseOnboarding(raw);
}

export async function clearOnboarding() {
  (await cookies()).delete(COOKIE);
}
