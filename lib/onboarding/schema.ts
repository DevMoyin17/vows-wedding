import { z } from "zod";
import { PACKAGES } from "@/lib/invitation/schema";
import { TEMPLATE_SLUGS } from "@/lib/invitation/templates";

/**
 * What a couple chooses before they have an account (docs/self-serve-plan.md,
 * onboarding steps 1–3). Kept in a cookie and in their sign-up metadata until
 * the draft invitation is created on their first sign-in.
 */

/** Same rule as the database: 3–40 characters, lowercase letters, numbers, single hyphens. */
export const SLUG_RULE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Use at least 3 characters")
  .max(40, "Use at most 40 characters")
  .regex(SLUG_RULE, "Use letters, numbers and single hyphens only");

const name = (label: string) =>
  z.string().trim().min(1, `Enter ${label}`).max(40, "Use at most 40 characters");

export const onboardingSchema = z.object({
  template: z.enum(TEMPLATE_SLUGS),
  package: z.enum(PACKAGES),
  first: name("the first name"),
  second: name("the second name"),
  /** YYYY-MM-DD, or empty when the date is not decided yet. */
  date: z
    .string()
    .trim()
    .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "Choose a valid date")
    .default(""),
  slug: slugSchema,
});

export type Onboarding = z.infer<typeof onboardingSchema>;

/** "Adé Ọlá" → "ade-ola": lowercase ASCII words joined by hyphens. */
export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
}

/** Address ideas from the couple's names (and the year, when there is a date). */
export function suggestSlugs(first: string, second: string, date = ""): string[] {
  const a = slugify(first);
  const b = slugify(second);
  if (!a || !b) return [];
  const year = /^\d{4}/.exec(date)?.[0];
  const ideas = [
    `${a}-and-${b}`,
    `${a}-${b}`,
    year ? `${a}-${b}-${year}` : `${a}${b}`,
    `${b}-and-${a}`,
    year ? `${a}-and-${b}-${year}` : `${a}-weds-${b}`,
  ];
  return [...new Set(ideas)].filter((s) => slugSchema.safeParse(s).success);
}

/** The draft's starting content: just what onboarding asked for. */
export function initialDraft(o: Onboarding) {
  return {
    couple: { first: o.first, second: o.second },
    // midday in Lagos, so the calendar date never shifts with the time zone
    ...(o.date ? { date: `${o.date}T12:00:00+01:00` } : {}),
    timeZone: "Africa/Lagos",
  };
}

/** Validated choices from a cookie value or user metadata, or null. */
export function parseOnboarding(raw: unknown): Onboarding | null {
  let value = raw;
  if (typeof raw === "string") {
    try {
      value = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  const parsed = onboardingSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}
