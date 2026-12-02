"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/user";
import { fieldErrors } from "@/lib/auth/validation";
import { PACKAGES } from "@/lib/invitation/schema";
import { templateAllowed, templateFor } from "@/lib/invitation/templates";
import { createDraft } from "@/lib/onboarding/create";
import { onboardingSchema, slugSchema, suggestSlugs } from "@/lib/onboarding/schema";
import { clearOnboarding, saveOnboarding } from "@/lib/onboarding/store";
import { guestApi } from "@/lib/supabase/server";

export type AddressStatus = "available" | "invalid" | "reserved" | "taken" | "error";

/** Live "is this address free?" for onboarding step 3 (works before sign-up). */
export async function checkAddress(raw: string): Promise<AddressStatus> {
  const parsed = slugSchema.safeParse(raw);
  if (!parsed.success) return "invalid";
  const { data, error } = await guestApi().rpc("check_slug", { p_slug: parsed.data });
  if (error) {
    console.error("check_slug failed:", error.message);
    return "error";
  }
  return (["available", "invalid", "reserved", "taken"] as const).includes(data as never)
    ? (data as AddressStatus)
    : "error";
}

export type StartState = {
  error?: string;
  fields?: Partial<Record<"first" | "second" | "date" | "slug" | "template" | "package", string>>;
  suggestions?: string[];
};

const text = (data: FormData, key: string) => {
  const value = data.get(key);
  return typeof value === "string" ? value : "";
};

const ADDRESS_PROBLEM: Record<string, string> = {
  taken: "That address is taken. Try one of these:",
  reserved: "That address is reserved. Try one of these:",
  invalid: "Use letters, numbers and single hyphens only.",
};

/**
 * "Create my invitation". Signed in: the draft is created now. Otherwise the
 * choices are kept and the couple creates an account first; the draft is
 * created on their first sign-in (/new/finish).
 */
export async function startInvitation(_prev: StartState, data: FormData): Promise<StartState> {
  const parsed = onboardingSchema.safeParse({
    template: text(data, "template"),
    package: text(data, "package"),
    first: text(data, "first"),
    second: text(data, "second"),
    date: text(data, "date"),
    slug: text(data, "slug"),
  });
  if (!parsed.success) return { fields: fieldErrors(parsed.error) };
  const choices = parsed.data;

  const template = templateFor(choices.template);
  if (!template || !(PACKAGES as readonly string[]).includes(choices.package)) {
    return { error: "Choose a template and a package." };
  }
  if (!templateAllowed(template, choices.package)) {
    return { error: "That template needs a higher package. Go back and choose again." };
  }
  if (choices.date && Date.parse(`${choices.date}T12:00:00+01:00`) < Date.now() - 86_400_000) {
    return { fields: { date: "Choose a date in the future" } };
  }

  const status = await checkAddress(choices.slug);
  if (status === "error") return { error: "We couldn't check that address. Please try again." };
  if (status !== "available") {
    const ideas = suggestSlugs(choices.first, choices.second, choices.date).filter(
      (s) => s !== choices.slug,
    );
    const free: string[] = [];
    for (const idea of ideas) {
      if ((await checkAddress(idea)) === "available") free.push(idea);
      if (free.length === 3) break;
    }
    return {
      fields: { slug: ADDRESS_PROBLEM[status] ?? ADDRESS_PROBLEM.invalid },
      suggestions: free,
    };
  }

  const user = await getCurrentUser();
  if (!user) {
    await saveOnboarding(choices);
    redirect("/signup?next=/new/finish");
  }

  const result = await createDraft(user, choices);
  if (!result.ok) {
    return {
      error:
        result.error === "too_many_drafts"
          ? "You already have three unpaid drafts. Finish or delete one from your dashboard first."
          : "We couldn't create your invitation. Please try again.",
    };
  }
  await clearOnboarding();
  redirect(`/dashboard/${result.id}`);
}
