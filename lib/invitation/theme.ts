import type { CSSProperties } from "react";
import type { TemplateSlug } from "./templates";

/**
 * The couple's colours, layered on a template. Every template derives its
 * colours from the --tc-* tokens (accent, metal and their tints; Velvet maps
 * its wine and gold onto them), so overriding these on the invitation root
 * recolours headings, buttons, cards, rules, foil and fine lines. The
 * --color-* tokens follow from them inside each template, which keeps text
 * readable on dark templates.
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

/** The colours an invitation is drawn in: the couple's choice, else the template's own (its first swatch). */
export function resolvedColours(
  template: TemplateSlug,
  theme: ThemeColours | undefined,
): { accent: string; metal: string } {
  const own = SWATCHES[template][0]!;
  return {
    accent: theme?.accent && HEX.test(theme.accent) ? theme.accent : own.accent,
    metal: theme?.metal && HEX.test(theme.metal) ? theme.metal : own.metal,
  };
}

/** Names guests know, for describing a colour in the dress code. */
const COLOUR_NAMES: [string, string][] = [
  ["White", "#ffffff"],
  ["Ivory", "#f8f4e6"],
  ["Cream", "#f3e8d5"],
  ["Champagne", "#cdb68c"],
  ["Linen", "#e6e0d6"],
  ["Sand", "#e0cfae"],
  ["Blush", "#f2d4d4"],
  ["Blush pink", "#e7b4b8"],
  ["Dusty rose", "#c99aa4"],
  ["Rose", "#b56576"],
  ["Rose gold", "#b9877a"],
  ["Rosewood", "#7a4a44"],
  ["Mauve", "#b48aa6"],
  ["Lavender", "#b3a2c4"],
  ["Amethyst", "#5c4a73"],
  ["Plum", "#4a1d4f"],
  ["Wine", "#6b1a29"],
  ["Burgundy", "#800020"],
  ["Red", "#b22222"],
  ["Coral", "#e8836b"],
  ["Peach", "#e8b59a"],
  ["Terracotta", "#b5583a"],
  ["Burnt orange", "#c0601f"],
  ["Rust", "#8f4325"],
  ["Clay", "#a0684f"],
  ["Mocha", "#6f4e37"],
  ["Chocolate", "#4a2c20"],
  ["Taupe", "#8b7d6b"],
  ["Bronze", "#8c6a3f"],
  ["Copper", "#b87333"],
  ["Gold", "#c9a044"],
  ["Antique gold", "#7d6224"],
  ["Olive", "#6b6b35"],
  ["Sage", "#a3b18a"],
  ["Mint", "#b8dcc8"],
  ["Emerald", "#1f6b4a"],
  ["Forest green", "#1f3a2c"],
  ["Teal", "#2f6f73"],
  ["Sea glass", "#8fb8b0"],
  ["Mist", "#d5dfe0"],
  ["Sky blue", "#a8c8e0"],
  ["Dusty blue", "#7f9cb5"],
  ["Ocean blue", "#244a6b"],
  ["Navy", "#1c2a4c"],
  ["Silver", "#a3a9ae"],
  ["Grey", "#8a8f94"],
  ["Charcoal", "#3a3d42"],
  ["Black", "#111111"],
];

/** sRGB hex → CIELAB (D65), so distances match what people see. */
function lab(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const [r, g, b] = [lin((n >> 16) & 255), lin((n >> 8) & 255), lin(n & 255)];
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
  const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

/** The closest familiar name for a colour. */
export function colourName(hex: string): string {
  const [l1, a1, b1] = lab(hex);
  let best = COLOUR_NAMES[0]![0];
  let bestDistance = Infinity;
  for (const [name, value] of COLOUR_NAMES) {
    const [l2, a2, b2] = lab(value);
    const d = (l1 - l2) ** 2 + (a1 - a2) ** 2 + (b1 - b2) ** 2;
    if (d < bestDistance) {
      bestDistance = d;
      best = name;
    }
  }
  return best;
}

/**
 * The dress code palette: always the invitation's own colours (the accent,
 * the metal and a soft tint of the accent), so what guests are asked to wear
 * matches the design the couple chose.
 */
export function dressPalette(
  template: TemplateSlug,
  theme: ThemeColours | undefined,
): { name: string; color: string }[] {
  const { accent, metal } = resolvedColours(template, theme);
  const colours = [accent, metal, shade(accent, 0.78)];
  const seen = new Set<string>();
  return colours.flatMap((color) => {
    const name = colourName(color);
    if (seen.has(name)) return [];
    seen.add(name);
    return [{ name, color }];
  });
}
