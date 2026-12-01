/**
 * Friendly copy for Supabase Auth errors. Unknown errors get a generic line;
 * the real error is logged on the server, never shown.
 */
const MESSAGES: Record<string, string> = {
  invalid_credentials: "That email and password don't match. Check them and try again.",
  email_not_confirmed: "Please verify your email first. We can send the link again.",
  user_already_exists: "There is already an account with that email. Sign in instead.",
  email_exists: "There is already an account with that email. Sign in instead.",
  weak_password: "Choose a stronger password: at least 8 characters, with letters and numbers.",
  same_password: "Choose a password you haven't used before.",
  over_email_send_rate_limit:
    "We've sent several emails already. Please wait a minute and try again.",
  over_request_rate_limit: "Too many attempts. Please wait a minute and try again.",
  email_address_invalid: "Enter a valid email address.",
  otp_expired: "That link has expired. Request a new one below.",
  signup_disabled: "Sign-ups are paused right now. Please try again later.",
};

export const GENERIC_ERROR = "Something went wrong. Please try again.";

export function authMessage(error: { code?: string; message?: string } | null | undefined): string {
  if (!error) return GENERIC_ERROR;
  const known = error.code ? MESSAGES[error.code] : undefined;
  if (known) return known;
  console.error("Supabase Auth error:", error.code ?? "(no code)", error.message);
  return GENERIC_ERROR;
}
