import { z } from "zod";

/**
 * Sign-up and sign-in rules. The password rules mirror the Supabase Auth
 * settings in supabase/config.jsonc (minimum 8 characters, letters and digits),
 * so couples see the problem before the request is sent.
 */
export const PASSWORD_MIN = 8;

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Enter your email address")
  .max(254, "That email address is too long")
  .pipe(z.email("Enter a valid email address"));

export const newPasswordSchema = z
  .string()
  .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters`)
  .max(72, "Use at most 72 characters")
  .refine((p) => /[a-zA-Z]/.test(p) && /\d/.test(p), "Use both letters and numbers");

export const signUpSchema = z.object({
  fullName: z.string().trim().min(1, "Enter your name").max(80, "Use at most 80 characters"),
  email: emailSchema,
  password: newPasswordSchema,
});

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password"),
});

export const resetPasswordSchema = z
  .object({ password: newPasswordSchema, confirm: z.string() })
  .refine((v) => v.password === v.confirm, {
    message: "The passwords do not match",
    path: ["confirm"],
  });

/**
 * Where to go after signing in. Only paths on this site are allowed, so a
 * crafted link (?next=https://evil.example) cannot send someone elsewhere.
 */
export function safeNext(value: unknown, fallback = "/dashboard"): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (/[\r\n]/.test(value)) return fallback;
  // never bounce back into the sign-in pages themselves
  if (/^\/(signin|signup|auth)(\/|\?|$)/.test(value)) return fallback;
  return value;
}

export type FieldErrors<K extends string> = Partial<Record<K, string>>;

/** The first message for each field of a failed parse. */
export function fieldErrors<K extends string>(error: z.ZodError): FieldErrors<K> {
  const out: Partial<Record<string, string>> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out as FieldErrors<K>;
}
