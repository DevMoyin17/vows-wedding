"use server";

import { after } from "next/server";
import { sendWelcome } from "@/lib/mail/notify";
import { redirect } from "next/navigation";
import { authMessage, GENERIC_ERROR } from "@/lib/auth/errors";
import { pendingEmail, rememberPendingEmail } from "@/lib/auth/pending-email";
import { readOnboarding } from "@/lib/onboarding/store";
import {
  emailSchema,
  fieldErrors,
  resetPasswordSchema,
  safeNext,
  signInSchema,
  signUpSchema,
  type FieldErrors,
} from "@/lib/auth/validation";
import { SITE_URL } from "@/lib/site";
import { sessionClient } from "@/lib/supabase/session";

export type AuthFormState = {
  error?: string;
  notice?: string;
  fields?: FieldErrors<"fullName" | "email" | "password" | "confirm">;
  /** What the person typed, so a failed submit does not clear the form. */
  values?: { fullName?: string; email?: string };
  /** Sign-in failed because the email is not verified yet. */
  needsVerification?: boolean;
};

const text = (data: FormData, key: string) => {
  const value = data.get(key);
  return typeof value === "string" ? value : "";
};

const callbackUrl = (next: string) => `${SITE_URL}/auth/callback?next=${encodeURIComponent(next)}`;

// ---------------------------------------------------------------------------

export async function signUp(_prev: AuthFormState, data: FormData): Promise<AuthFormState> {
  const values = { fullName: text(data, "fullName"), email: text(data, "email") };
  const parsed = signUpSchema.safeParse({ ...values, password: text(data, "password") });
  if (!parsed.success) return { fields: fieldErrors(parsed.error), values };

  const next = safeNext(text(data, "next"));
  const supabase = await sessionClient();
  const { data: result, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: callbackUrl(next),
      // onboarding choices travel with the account, in case the verification
      // link is opened on another device (see /new/finish)
      data: { full_name: parsed.data.fullName, onboarding: await readOnboarding() },
    },
  });
  if (error) return { error: authMessage(error), values };
  // Supabase answers a sign-up for an email that already has an account with
  // a user that has no identities, and sends nothing. Say so instead of
  // waiting on an email that will never come.
  if (result.user && (result.user.identities?.length ?? 0) === 0) {
    return {
      error: "An account with this email already exists. Sign in, or reset your password.",
      values,
    };
  }
  if (result.user) {
    const to = { email: parsed.data.email, name: parsed.data.fullName };
    after(() => sendWelcome(to));
  }

  // email confirmation off (local development): signed in straight away
  if (result.session) redirect(next);

  await rememberPendingEmail(parsed.data.email);
  redirect("/check-email");
}

export async function signIn(_prev: AuthFormState, data: FormData): Promise<AuthFormState> {
  const values = { email: text(data, "email") };
  const parsed = signInSchema.safeParse({ ...values, password: text(data, "password") });
  if (!parsed.success) return { fields: fieldErrors(parsed.error), values };

  const supabase = await sessionClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (error.code === "email_not_confirmed") {
      await rememberPendingEmail(parsed.data.email);
      return { error: authMessage(error), values, needsVerification: true };
    }
    return { error: authMessage(error), values };
  }

  const next = safeNext(text(data, "next"));
  // an invitation set up before signing in is created now
  redirect(next === "/dashboard" && (await readOnboarding()) ? "/new/finish" : next);
}

export async function resendVerification(
  _prev: AuthFormState,
  data: FormData,
): Promise<AuthFormState> {
  const email = (await pendingEmail()) ?? text(data, "email");
  const parsed = emailSchema.safeParse(email);
  if (!parsed.success) return { error: "Enter your email address and sign in again." };

  const supabase = await sessionClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: parsed.data,
    options: { emailRedirectTo: callbackUrl(safeNext(text(data, "next"))) },
  });
  if (error) return { error: authMessage(error) };
  await rememberPendingEmail(parsed.data);
  return { notice: `We've sent a new link to ${parsed.data}.` };
}

export async function requestPasswordReset(
  _prev: AuthFormState,
  data: FormData,
): Promise<AuthFormState> {
  const values = { email: text(data, "email") };
  const parsed = emailSchema.safeParse(values.email);
  if (!parsed.success) return { fields: { email: parsed.error.issues[0]?.message }, values };

  const supabase = await sessionClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
    redirectTo: callbackUrl("/reset-password"),
  });
  // rate limits are worth reporting; anything else gets the same answer
  // whether or not the account exists, so nobody can probe for accounts
  if (error?.code === "over_email_send_rate_limit" || error?.code === "over_request_rate_limit") {
    return { error: authMessage(error), values };
  }
  if (error) authMessage(error);
  return {
    notice: `If there is an account for ${parsed.data}, a link to choose a new password is on its way.`,
    values,
  };
}

export async function resetPassword(_prev: AuthFormState, data: FormData): Promise<AuthFormState> {
  const parsed = resetPasswordSchema.safeParse({
    password: text(data, "password"),
    confirm: text(data, "confirm"),
  });
  if (!parsed.success) return { fields: fieldErrors(parsed.error) };

  const supabase = await sessionClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { error: "That link has expired. Request a new one." };

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: authMessage(error) };
  redirect("/dashboard?password=updated");
}

export async function signOut() {
  const supabase = await sessionClient();
  const { error } = await supabase.auth.signOut();
  if (error) console.error("Sign-out failed:", error.message || GENERIC_ERROR);
  redirect("/signin?signedout=1");
}
