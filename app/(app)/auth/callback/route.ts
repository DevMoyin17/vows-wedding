import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/auth/validation";
import { sessionClient } from "@/lib/supabase/session";

const OTP_TYPES: readonly EmailOtpType[] = [
  "signup",
  "recovery",
  "email_change",
  "email",
  "invite",
];

/**
 * Where links in VOWS emails land: email verification and password reset.
 * Supabase sends either a PKCE `code` (the default) or a `token_hash` (custom
 * email templates). Either way the person is signed in and sent on to `next`.
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const next = safeNext(url.searchParams.get("next"));
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;

  const supabase = await sessionClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
    console.error("Auth callback: code exchange failed:", error.code ?? error.message);
  } else if (tokenHash && type && OTP_TYPES.includes(type)) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
    console.error("Auth callback: token verification failed:", error.code ?? error.message);
  }

  // Supabase reports a used or expired link as ?error_code=otp_expired
  const expired = url.searchParams.get("error_code") === "otp_expired";
  return NextResponse.redirect(
    new URL(`/signin?link=${expired ? "expired" : "invalid"}`, url.origin),
  );
}
