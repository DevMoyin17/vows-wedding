/**
 * Normalise a phone number to E.164. Nigerian local numbers (080…, 70…)
 * become +234…. Returns null when the input cannot be a phone number.
 *
 * Mirrors public.normalize_phone() in the database
 * (supabase/migrations/20261201145138_platform_schema.sql) — keep them in sync.
 * The database is the authority; this copy gives instant feedback in forms.
 */
export function normalizePhone(input: string | null | undefined): string | null {
  const raw = (input ?? "").trim();
  let digits = raw.replace(/\D/g, "");
  if (digits === "") return null;

  if (raw.startsWith("+")) {
    // already international
  } else if (digits.startsWith("00")) {
    digits = digits.slice(2);
  } else if (digits.startsWith("234")) {
    // country code without +
  } else if (digits.startsWith("0") && digits.length === 11) {
    digits = "234" + digits.slice(1);
  } else if (digits.length === 10 && /^[789]/.test(digits)) {
    digits = "234" + digits;
  } else {
    return null;
  }

  if (digits.length < 8 || digits.length > 15) return null;
  if (digits.startsWith("234") && digits.length !== 13) return null;

  return "+" + digits;
}

/** wa.me link for an E.164 number, with an optional pre-filled message. */
export function whatsappLink(e164: string, message?: string): string {
  const base = `https://wa.me/${e164.replace(/^\+/, "")}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
