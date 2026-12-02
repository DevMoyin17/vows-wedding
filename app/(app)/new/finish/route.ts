import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/user";
import { createDraft } from "@/lib/onboarding/create";
import { parseOnboarding } from "@/lib/onboarding/schema";
import { clearOnboarding, readOnboarding } from "@/lib/onboarding/store";
import { sessionClient } from "@/lib/supabase/session";

/**
 * After sign-up and email verification (or sign-in), turn the onboarding
 * choices into the couple's draft invitation. The choices come from the
 * onboarding cookie or, when the verification link was opened on another
 * device, from the metadata saved at sign-up.
 */
export async function GET(request: NextRequest) {
  const to = (path: string) => NextResponse.redirect(new URL(path, request.url));

  const user = await getCurrentUser();
  if (!user) return to("/signin?next=/new/finish");

  const supabase = await sessionClient();
  const { data: auth } = await supabase.auth.getUser();
  const fromMetadata = parseOnboarding(auth.user?.user_metadata?.onboarding);
  const choices = (await readOnboarding()) ?? fromMetadata;
  if (!choices) return to("/dashboard");

  const result = await createDraft(user, choices);

  // either way, these choices are done with
  await clearOnboarding();
  if (fromMetadata) await supabase.auth.updateUser({ data: { onboarding: null } });

  if (!result.ok) return to(`/dashboard?draft=${result.error}`);
  return to(`/dashboard/${result.id}`);
}
