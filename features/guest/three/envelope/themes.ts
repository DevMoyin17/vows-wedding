/**
 * Material presets for the 3D envelope — one per Figma template (04 —
 * Templates). The envelope, seal and card are the same model in every
 * template; only these values change. A couple's own colours are layered
 * on top with `resolveTheme` (URL overrides for now, saved settings later).
 *
 *  satin   backdrop colour ramp: [shadow, mid, highlight]
 *  paper   outside of the envelope
 *  liner   inside of the flap and the open mouth (foil when metalness > 0)
 *  lace    trim along the flap and mouth edges (null = none)
 *  seal    wax seal; the monogram comes from the couple's initials
 *  card    invitation card paper, gold border and inks
 *  props   pearls and rose petals on the satin
 */

export type MetalMaterial = { color: string; metalness: number; roughness: number };

/** What makes each design's envelope its own, beyond colour. */
export type EnvelopeStyle = {
  /**
   * What the guest opens:
   *  - envelope: a landscape envelope on satin (the classic opening)
   *  - wrap: a tall portrait envelope, a side flap and a vellum wrap held by
   *    the seal, tilted on the satin (Velvet Vows)
   *  - gate: a tall portrait envelope that opens like a gate, two doors
   *    parting left and right when the seal breaks; a band across them, its
   *    colour the vellum's (or the liner's)
   */
  layout: "envelope" | "wrap" | "gate";
  /** the flap's outline */
  flap: "point" | "scallop" | "round";
  /** the pocket's opening (the lower flaps' edge) */
  pocket: "point" | "scallop";
  /** what is pressed into the wax */
  emblem: "monogram" | "floral";
  /** a satin ribbon and bow close the envelope instead of a wax seal (its colour) */
  ribbon: string | null;
  /** a sheer vellum sheet wrapped across the envelope (its colour) */
  vellum: string | null;
  /** flower sprays laid over the envelope (white-backed artwork) */
  florals: string | null;
  /** where the sprays sit: both lower corners, or top right and bottom left */
  floralsAt: "bottom" | "diagonal";
  /** the couple's names in script on the flap ("From Simeon & Janet") */
  flapScript: boolean;
  /** a sprig of baby's breath tucked under the bow (its flowers' colour) */
  sprig: string | null;
};

export type EnvelopeTheme = {
  name: string;
  satin: [string, string, string];
  paper: { color: string; roughness: number; sheen?: string; wash?: string };
  liner: MetalMaterial;
  lace: { color: string } | null;
  seal: MetalMaterial;
  card: { paper: string; border: string; inks: [string, string, string, string] };
  props: { pearls: string | null; petals: string | null };
  style: EnvelopeStyle;
};

const PLAIN: EnvelopeStyle = {
  layout: "envelope",
  flap: "point",
  pocket: "point",
  emblem: "monogram",
  ribbon: null,
  vellum: null,
  florals: null,
  floralsAt: "bottom",
  flapScript: false,
  sprig: null,
};

export type ResolvedTheme = EnvelopeTheme & { key: string };

const GOLD: MetalMaterial = { color: "#c79a45", metalness: 0.9, roughness: 0.3 };

export const THEMES: Record<string, EnvelopeTheme> = {
  "terracotta-suede": {
    name: "Terracotta & Gold",
    satin: ["#c7b39a", "#e8dccb", "#f8f2e9"],
    paper: { color: "#a9542b", roughness: 1, sheen: "#d48a5e" },
    liner: { color: "#efe3d1", metalness: 0, roughness: 0.95 },
    lace: null,
    seal: { color: "#bf9a5a", metalness: 0.88, roughness: 0.36 },
    card: {
      paper: "#fcf8f1",
      border: "#b8935a",
      inks: ["#a9542b", "#3d2a20", "#7d6a5c", "#3d2a20"],
    },
    props: { pearls: null, petals: "#f3e6d6" },
    style: { ...PLAIN, layout: "gate" },
  },
  "heirloom-lace": {
    name: "Heirloom Lace",
    satin: ["#b9817f", "#d9aeb0", "#f1d1d3"],
    paper: { color: "#e9c1bb", roughness: 0.92, sheen: "#f7dcd6" },
    liner: { color: "#f3d9d8", metalness: 0, roughness: 0.92 },
    lace: null,
    seal: GOLD,
    card: {
      paper: "#fdfcf9",
      border: "#c39a48",
      inks: ["#7a5e1f", "#1c1c1c", "#5e5e5e", "#1c1c1c"],
    },
    props: { pearls: "#f7f2ec", petals: "#f3c4ca" },
    style: {
      ...PLAIN,
      ribbon: "#e2a49f",
      sprig: "#fbf6f2",
    },
  },
  "modern-royalty": {
    name: "Modern Royalty",
    satin: ["#a9aaae", "#d9dadd", "#f6f6f7"],
    paper: { color: "#fbfbf9", roughness: 0.85 },
    liner: { color: "#d6b061", metalness: 1, roughness: 0.28 },
    lace: null,
    seal: GOLD,
    card: {
      paper: "#fdfcf9",
      border: "#c39a48",
      inks: ["#7a5e1f", "#1c1c1c", "#5e5e5e", "#1c1c1c"],
    },
    props: { pearls: null, petals: null },
    style: { ...PLAIN, layout: "gate", vellum: "#eadfc8" },
  },
  "garden-romance": {
    name: "Garden Romance",
    satin: ["#d8c3b6", "#efe2d8", "#fbf5ef"],
    paper: { color: "#5f6741", roughness: 0.96, sheen: "#7c8558" },
    liner: { color: "#e8c9bd", metalness: 0, roughness: 0.9 },
    lace: null,
    seal: { color: "#d9879a", metalness: 0.2, roughness: 0.42 },
    card: {
      paper: "#fdfcf8",
      border: "#b98466",
      inks: ["#7d5a45", "#24301f", "#5c6358", "#24301f"],
    },
    props: { pearls: null, petals: "#f4c6cf" },
    style: {
      ...PLAIN,
      flap: "scallop",
      pocket: "scallop",
      emblem: "floral",
      florals: "/assets/templates/garden-floral.webp",
      floralsAt: "diagonal",
      flapScript: true,
    },
  },
  "velvet-vows": {
    name: "Velvet Vows",
    satin: ["#2c0910", "#561522", "#8a2b3b"],
    paper: { color: "#6b1a29", roughness: 1, sheen: "#d77a8a" },
    liner: { color: "#caa04c", metalness: 1, roughness: 0.38 },
    lace: null,
    seal: GOLD,
    card: {
      paper: "#fbf6ee",
      border: "#b8903f",
      inks: ["#7a5e1f", "#2a0d12", "#5a4a46", "#2a0d12"],
    },
    props: { pearls: null, petals: null },
    style: { ...PLAIN, layout: "wrap", vellum: "#f7f1ea" },
  },
  "midnight-editorial": {
    name: "Midnight Editorial",
    satin: ["#b5a58e", "#dfd2bf", "#f5eee3"],
    paper: { color: "#f1ebe0", roughness: 0.9, sheen: "#fbf7f0" },
    liner: { color: "#d0aa56", metalness: 1, roughness: 0.3 },
    lace: null,
    seal: GOLD,
    card: {
      paper: "#fbfaf6",
      border: "#b8903f",
      inks: ["#7a5e1f", "#121a2e", "#4f5566", "#121a2e"],
    },
    props: { pearls: null, petals: "#efe4d2" },
    style: { ...PLAIN, ribbon: "#d6c19b" },
  },
  "watercolour-coast": {
    name: "Watercolour Coast",
    satin: ["#a8abad", "#dcdfe0", "#f8f8f7"],
    paper: { color: "#f7f9f9", roughness: 0.92, wash: "#9cc6d0" },
    liner: { color: "#c9ced2", metalness: 1, roughness: 0.3 },
    lace: null,
    seal: { color: "#b8bdc3", metalness: 0.95, roughness: 0.28 },
    card: {
      paper: "#fdfdfb",
      border: "#9fb7bf",
      inks: ["#55707a", "#1d2b30", "#5b6669", "#1d2b30"],
    },
    props: { pearls: "#f4f3f0", petals: null },
    style: { ...PLAIN, flap: "round", florals: "/assets/templates/coast-floral.webp" },
  },
};

/* ------------------------------------------------------- colour helpers --- */

type Rgb = [number, number, number];

const hex = (h: string): Rgb => {
  const n = parseInt(h.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const toHex = (rgb: number[]) =>
  `#${rgb
    .map((v) =>
      Math.round(Math.min(255, Math.max(0, v)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
const mix = (a: string, b: string, t: number) => {
  const hb = hex(b);
  return toHex(hex(a).map((v, i) => v + (hb[i]! - v) * t));
};
const isHex = (s: string | null): s is string => /^#?[0-9a-f]{6}$/i.test(s || "");
const norm = (s: string) => (s.startsWith("#") ? s : `#${s}`);

/** a satin ramp from one colour: deeper folds, paler highlights */
export const satinRamp = (c: string): [string, string, string] => [
  mix(c, "#000000", 0.2),
  c,
  mix(c, "#ffffff", 0.45),
];

/**
 * The theme for this page: a template preset plus the couple's overrides.
 * Overrides (prototype): ?theme=<key>&satin=<hex>&paper=<hex>&seal=<hex>&lace=<hex|none>
 * Call from the browser (effects/memos in client components); on the server
 * pass `search` explicitly.
 */
export function resolveTheme(
  templateKey: string,
  search: string = typeof window !== "undefined" ? window.location.search : "",
): ResolvedTheme {
  const q = new URLSearchParams(search);
  const requested = q.get("theme");
  const key =
    requested && THEMES[requested]
      ? requested
      : THEMES[templateKey]
        ? templateKey
        : "heirloom-lace";
  const base = THEMES[key]!;
  const t: ResolvedTheme = { ...structuredClone(base), key };
  const satin = q.get("satin");
  const paper = q.get("paper");
  const seal = q.get("seal");
  const lace = q.get("lace");
  if (isHex(satin)) t.satin = satinRamp(norm(satin));
  if (isHex(paper)) t.paper = { ...t.paper, color: norm(paper), wash: undefined, sheen: undefined };
  if (isHex(seal)) t.seal = { ...t.seal, color: norm(seal) };
  if (lace === "none") t.lace = null;
  else if (isHex(lace)) t.lace = { color: norm(lace) };
  return t;
}

/** Relative lightness 0..1 (quick luma, enough to tell a dark backdrop from a light one). */
const luma = (h: string) => {
  const [r, g, b] = hex(h);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};

/**
 * The couple's colour code on the envelope. Their first colour becomes the
 * envelope itself (its paper, the backdrop's tint, the ribbon or band), the
 * second the metal (seal, foil lining, the card's border). The shape, the
 * flowers and the opening stay the design's own. `inkAccent` is the first
 * colour as text may use it (already shaded for contrast by the caller).
 */
export function withCoupleColours(
  t: ResolvedTheme,
  colours: { accent?: string; metal?: string; inkAccent?: string },
): ResolvedTheme {
  const out: ResolvedTheme = structuredClone(t);
  const accent = isHex(colours.accent ?? null) ? norm(colours.accent!) : null;
  const metal = isHex(colours.metal ?? null) ? norm(colours.metal!) : null;
  if (accent) {
    out.paper = {
      color: accent,
      roughness: out.paper.roughness,
      sheen: mix(accent, "#ffffff", 0.3),
    };
    // a dark backdrop stays dark (Velvet), a light one takes a pale tint
    out.satin =
      luma(t.satin[1]) < 0.35
        ? satinRamp(mix(accent, "#000000", 0.35))
        : satinRamp(mix(accent, "#ffffff", 0.72));
    if (out.style.ribbon) out.style = { ...out.style, ribbon: mix(accent, "#ffffff", 0.55) };
    if (out.lace) out.lace = { color: mix(accent, "#ffffff", 0.7) };
    if (out.props.petals) out.props = { ...out.props, petals: mix(accent, "#ffffff", 0.75) };
    // a non-metal lining picks up a pale tint of the envelope
    if (out.liner.metalness === 0) out.liner = { ...out.liner, color: mix(accent, "#ffffff", 0.8) };
    if (colours.inkAccent && isHex(colours.inkAccent)) {
      out.card = {
        ...out.card,
        inks: [norm(colours.inkAccent), ...out.card.inks.slice(1)] as [
          string,
          string,
          string,
          string,
        ],
      };
    }
  }
  if (metal) {
    out.seal = { ...out.seal, color: metal };
    if (out.liner.metalness > 0) out.liner = { ...out.liner, color: metal };
    out.card = { ...out.card, border: metal };
  }
  return out;
}
