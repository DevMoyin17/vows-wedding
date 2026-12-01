import type { Variants } from "framer-motion";

/** Motion presets from the Figma motion notes (Framer Motion + GSAP). */
export const springs = {
  press: { type: "spring", stiffness: 520, damping: 16, mass: 1 },
  seal: { type: "spring", stiffness: 280, damping: 22, mass: 1 },
  reveal: { type: "spring", stiffness: 260, damping: 24, mass: 1 },
  toast: { type: "spring", stiffness: 420, damping: 32, mass: 1 },
} as const;

export const easeCinematic = "power2.inOut";

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Shared viewport config for the single-page scroll reveals. */
export const inView = { once: true, amount: 0.15 } as const;

/** Scroll-reveal for scene children: rise into place, or just fade with reduced motion. */
export const riseChild: Variants = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 0.61, 0.36, 1] } },
};

export const reducedChild: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.2 } },
};
