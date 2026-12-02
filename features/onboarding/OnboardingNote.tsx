import { readOnboarding } from "@/lib/onboarding/store";

const PACKAGE_NAMES = { essential: "Essential", signature: "Signature", luxe: "Luxe" } as const;

/**
 * On the sign-up and sign-in pages: the invitation the couple has just set up,
 * so they know it will be waiting for them.
 */
export async function OnboardingNote() {
  const choices = await readOnboarding();
  if (!choices) return null;
  return (
    <div className="mb-6 rounded-2xl border border-gold/40 bg-gold-soft/25 px-5 py-4">
      <p className="text-xs font-semibold tracking-[0.2em] text-wine uppercase">
        Your invitation is ready to save
      </p>
      <p className="mt-1 font-display text-2xl text-ink">
        {choices.first} <span className="text-wine">&amp;</span> {choices.second}
      </p>
      <p className="mt-0.5 text-sm text-muted">
        {PACKAGE_NAMES[choices.package]} · {choices.slug}
      </p>
    </div>
  );
}
