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
 * is the template's own. Any package may also pick any colour code.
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

/** WCAG relative luminance of a #rrggbb colour. */
function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
}

/** WCAG contrast ratio between two #rrggbb colours (1 to 21). */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** Paper-white text sits on the accent (buttons, bands); accent text sits on paper. */
const PAPER = "#ffffff";
/** Dark ink sits on the metal (foil buttons, the RSVP shortcut). */
const ON_METAL = "#1d160c";
const AA = 4.5;

/**
 * The couple's own colours, made readable. Any colour code may be picked; when
 * one would leave text unreadable it is shaded just enough to pass WCAG AA:
 * the accent darkens until white text reads on it, the metal lightens until
 * dark text reads on it. Colours that already pass are used exactly.
 */
export function readableAccent(hex: string): string {
  let c = hex.toLowerCase();
  for (let step = 0; step < 40 && contrast(c, PAPER) < AA; step++) c = shade(c, -0.05);
  return c;
}
export function readableMetal(hex: string): string {
  let c = hex.toLowerCase();
  for (let step = 0; step < 40 && contrast(c, ON_METAL) < AA; step++) c = shade(c, 0.06);
  return c;
}

/** CSS custom properties for the invitation root, or undefined when nothing is set. */
export function themeStyle(theme: ThemeColours | undefined): CSSProperties | undefined {
  if (!theme) return undefined;
  const vars: Record<string, string> = {};
  if (theme.accent && HEX.test(theme.accent)) {
    const a = readableAccent(theme.accent);
    Object.assign(vars, {
      "--tc-terracotta": a,
      // the exact colour picked, for surfaces with no text on them (envelope, doors)
      "--couple-surface": theme.accent.toLowerCase(),
      "--tc-terracotta-deep": shade(a, -0.22),
      "--tc-terracotta-soft": shade(a, 0.35),
    });
  }
  if (theme.metal && HEX.test(theme.metal)) {
    const m = readableMetal(theme.metal);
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
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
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

/** More names people type for wedding colours, beyond the ones above. */
const COLOUR_ALIASES: Record<string, string> = {
  lilac: "#c8a2c8",
  nude: "#e3bc9a",
  mustard: "#d4a017",
  babyblue: "#a7c7e7",
  royalblue: "#2a4b9b",
  winered: "#6b1a29",
  maroon: "#6d1a1a",
  armygreen: "#4b5320",
  bottlegreen: "#0b4d34",
  rosepink: "#e7a1b0",
  dustypink: "#d8a7b1",
  powderblue: "#b0cfe0",
  champagnegold: "#d4b47c",
  ash: "#b2b2ad",
  ashgrey: "#b2b2ad",
  peachpuff: "#e8b59a",
  offwhite: "#f6f1e7",
  beige: "#e6d5b8",
  brown: "#6f4e37",
  pink: "#e7a1b0",
  purple: "#5c3a7a",
  green: "#2e6b3f",
  blue: "#2a4b9b",
  orange: "#d9772b",
  yellow: "#e8c547",
  gray: "#8a8f94",
};

/** Wedding colour names, for suggestions while typing. */
export const COLOUR_SUGGESTIONS: readonly string[] = COLOUR_NAMES.map(([name]) => name);

const squash = (s: string) =>
  s
    .toLowerCase()
    .replace(/colou?r/g, "")
    .replace(/[^a-z]/g, "")
    .replace(/gray/g, "grey");

/**
 * What a couple typed in a colour box, as a hex code: a code ("#7a5f1e",
 * "7A5F1E", "#abc") or a colour name ("emerald", "Royal blue"). Null when it
 * is neither; the browser may still know the name (see the colour field).
 */
export function colourFromText(input: string): string | null {
  const text = input.trim();
  const code = text.replace(/^#/, "");
  if (/^[0-9a-f]{6}$/i.test(code)) return `#${code.toLowerCase()}`;
  if (/^[0-9a-f]{3}$/i.test(code)) {
    return `#${[...code.toLowerCase()].map((c) => c + c).join("")}`;
  }
  const key = squash(text);
  if (!key) return null;
  const named = COLOUR_NAMES.find(([name]) => squash(name) === key);
  if (named) return named[1];
  const alias = Object.entries(COLOUR_ALIASES).find(([name]) => squash(name) === key);
  return alias ? alias[1] : null;
}

/** How many colours a couple may pick for their colour code. */
export const COLOUR_CODE_MAX = 3;

/**
 * The theme a colour code sets: the first colour leads (headings, buttons),
 * the second becomes the metal (foil, seal, fine lines). With one colour the
 * current metal stays.
 */
export function themeFromColourCode(
  colours: string[],
  current: ThemeColours | undefined,
): ThemeColours | undefined {
  const [first, second] = colours.filter((c) => HEX.test(c)).map((c) => c.toLowerCase());
  if (!first) return current;
  const metal = second ?? current?.metal;
  return metal ? { accent: first, metal } : { accent: first };
}

/**
 * The dress code palette guests see. When the couple picked a colour code
 * (and it still leads the invitation's colours), those exact colours, up to
 * three (or, for hand-named palettes, up to six). Otherwise the invitation's own colours: the accent, the metal and a
 * soft tint. Either way it matches the invitation.
 */
export function dressPalette(
  template: TemplateSlug,
  theme: ThemeColours | undefined,
  picked?: { color: string; name?: string }[],
): { name: string; color: string }[] {
  const valid = (picked ?? []).filter((c) => HEX.test(c.color));
  // A palette whose names were set by hand (e.g. "Traditional: Purple") is shown as written,
  // up to the schema's six colours. Names the editor generates are recomputed, up to three.
  const named = valid.some((c) => c.name && c.name !== colourName(c.color.toLowerCase()));
  const own = valid.slice(0, named ? 6 : COLOUR_CODE_MAX).map((c) => ({
    name: named && c.name ? c.name : colourName(c.color.toLowerCase()),
    color: c.color.toLowerCase(),
  }));
  if (own.length && theme?.accent?.toLowerCase() === own[0]?.color) return own;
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
