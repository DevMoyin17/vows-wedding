import type { CSSProperties } from "react";
import type { TemplateSlug } from "./templates";

/**
 * The couple's colours, layered on a template. Templates are built from
 * tokens (--tc-* and --color-*), so overriding a handful of them on the
 * invitation root recolours headings, buttons, rules, foil and fine lines.
 */
export type ThemeColours = { accent?: string; metal?: string };

export type Swatch = { name: string; accent: string; metal: string };

/**
 * Curated colour sets per template (every package may pick these). The first
 * is the template's own. Luxe may pick any colour.
 */
export const SWATCHES: Record<TemplateSlug, Swatch[]> = {
  royalty: [
    { name: "Gold", accent: "#7a5f1e", metal: "#b8933a" },
    { name: "Champagne", accent: "#6f5a3a", metal: "#c9b089" },
    { name: "Silver", accent: "#4a4f57", metal: "#9ea6ac" },
    { name: "Emerald", accent: "#1f4d3a", metal: "#b8933a" },
  ],
  garden: [
    { name: "Rose gold", accent: "#7e4f46", metal: "#b9877a" },
    { name: "Olive", accent: "#4f5a32", metal: "#a8a26a" },
    { name: "Lavender", accent: "#5c4a73", metal: "#b3a2c4" },
    { name: "Peach", accent: "#9a5a3c", metal: "#d9a283" },
  ],
  lace: [
    { name: "Blush & gold", accent: "#7e4f46", metal: "#b8933a" },
    { name: "Dusty rose", accent: "#8c4a5a", metal: "#c99aa4" },
    { name: "Ivory & pearl", accent: "#5e5547", metal: "#cbbfa8" },
    { name: "Mauve", accent: "#6b4660", metal: "#b48aa6" },
  ],
  coast: [
    { name: "Sea glass", accent: "#3e6669", metal: "#9ea6ac" },
    { name: "Ocean", accent: "#244a6b", metal: "#9fb3c8" },
    { name: "Sand", accent: "#7a6447", metal: "#c9b48e" },
    { name: "Sage", accent: "#4c6650", metal: "#a9b8a4" },
  ],
  terracotta: [
    { name: "Terracotta", accent: "#a9542b", metal: "#b8935a" },
    { name: "Burnt orange", accent: "#b5571c", metal: "#c9a061" },
    { name: "Clay", accent: "#8f5a44", metal: "#b89a7a" },
    { name: "Wine", accent: "#7a2432", metal: "#b8935a" },
  ],
  velvet: [
    { name: "Wine & gold", accent: "#6b1a29", metal: "#c9a961" },
    { name: "Emerald & gold", accent: "#1f4d3a", metal: "#c9a961" },
    { name: "Plum & gold", accent: "#4a1d4f", metal: "#c9a961" },
    { name: "Navy & silver", accent: "#1c2a4c", metal: "#b9bec2" },
  ],
  midnight: [
    { name: "Navy & gold", accent: "#18213a", metal: "#b8933a" },
    { name: "Black & gold", accent: "#111111", metal: "#b8933a" },
    { name: "Navy & silver", accent: "#18213a", metal: "#9ea6ac" },
    { name: "Forest & gold", accent: "#1f3a2c", metal: "#b8933a" },
  ],
};

const HEX = /^#[0-9a-fA-F]{6}$/;

function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const channel = (v: number) =>
    Math.round(Math.min(255, Math.max(0, amount < 0 ? v * (1 + amount) : v + (255 - v) * amount)));
  const r = channel((n >> 16) & 255);
  const g = channel((n >> 8) & 255);
  const b = channel(n & 255);
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

/** CSS custom properties for the invitation root, or undefined when nothing is set. */
export function themeStyle(theme: ThemeColours | undefined): CSSProperties | undefined {
  if (!theme) return undefined;
  const vars: Record<string, string> = {};
  if (theme.accent && HEX.test(theme.accent)) {
    const a = theme.accent;
    Object.assign(vars, {
      "--tc-terracotta": a,
      "--tc-terracotta-deep": shade(a, -0.22),
      "--tc-terracotta-soft": shade(a, 0.35),
      "--color-text-accent": a,
      "--color-focus": a,
    });
  }
  if (theme.metal && HEX.test(theme.metal)) {
    const m = theme.metal;
    const deep = shade(m, -0.45);
    const high = shade(m, 0.6);
    Object.assign(vars, {
      "--tc-gold": m,
      "--tc-gold-deep": shade(m, -0.25),
      "--tc-gold-soft": shade(m, 0.35),
      "--color-accent-decorative": m,
      "--metal-base": m,
      "--metal-shadow": deep,
      "--metal-highlight": high,
      "--foil-gradient": `linear-gradient(165deg, ${deep} 14%, ${m} 34%, ${high} 50%, ${m} 66%, ${deep} 86%)`,
    });
  }
  return Object.keys(vars).length ? (vars as CSSProperties) : undefined;
}

/** Is this colour one of the template's curated sets? (Non-Luxe packages may only pick these.) */
export function isCuratedTheme(template: TemplateSlug, theme: ThemeColours): boolean {
  return SWATCHES[template].some(
    (s) =>
      (!theme.accent || s.accent.toLowerCase() === theme.accent.toLowerCase()) &&
      (!theme.metal || s.metal.toLowerCase() === theme.metal.toLowerCase()),
  );
}
