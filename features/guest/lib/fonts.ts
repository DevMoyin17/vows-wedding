/**
 * Font families for canvas drawing (3D textures, seal stamp).
 *
 * next/font renames families (e.g. "__Cormorant_Garamond_5a3f"), so canvas
 * code cannot use the plain name. The real family list is exposed as CSS
 * variables on <html> by app/(site)/layout.tsx; read them at runtime.
 */
export type FontRole = "display" | "body" | "script";

const VARS: Record<FontRole, { cssVar: string; fallback: string }> = {
  display: { cssVar: "--font-cormorant", fallback: '"Cormorant Garamond", Georgia, serif' },
  body: { cssVar: "--font-dm-sans", fallback: '"DM Sans", system-ui, sans-serif' },
  script: { cssVar: "--font-great-vibes", fallback: '"Great Vibes", cursive' },
};

export function fontFamily(role: FontRole): string {
  const { cssVar, fallback } = VARS[role];
  if (typeof window === "undefined") return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(cssVar).trim();
  return value ? `${value}, ${fallback}` : fallback;
}
