/* Run from the repo root: node scripts/templates/make-figma-templates.cjs */
/* eslint-disable @typescript-eslint/no-require-imports -- a plain Node script */
/* Generates the Figma templates (04 — Templates in Moyin's Design) as
   features/guest/styles/invitation-<slug>.css, from the token-driven
   terracotta stylesheet: every colour is swapped by its role in one pass,
   then the template's own extras (frames, foil, type) are appended. */
const fs = require("fs");
const path = require("path");
const OUT = "features/guest/styles";

const src = fs.readFileSync(path.join(OUT, "invitation-terracotta.css"), "utf8");

const hexToRgb = (h) => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].join(", ");
};

/* terracotta colour → role */
const HEX_ROLE = {
  "#f6efe4": "canvas",
  "#efe5d6": "canvasDeep",
  "#f3eadc": "canvasDeep",
  "#fcf8f1": "paper",
  "#fffaf2": "paperHi",
  "#e9dccb": "sand",
  "#ead9bd": "sand",
  "#a9542b": "accent",
  "#b5612f": "accentHi",
  "#8a4221": "accentDeep",
  "#c98a63": "accentSoft",
  "#f1dfd2": "blush",
  "#b8935a": "gold",
  "#d8c08f": "goldSoft",
  "#e3cfa8": "goldSoft",
  "#8f6f3a": "goldDeep",
  "#a8853f": "goldDeep",
  "#f1e2c2": "goldHi",
  "#f3e6cf": "goldHi",
  "#ecd49b": "goldHi",
  "#3b2a20": "ink",
  "#7b685b": "muted",
};
const RGB_ROLE = {
  "252, 248, 241": "paper",
  "255, 252, 246": "paperHi",
  "246, 239, 228": "canvas",
  "169, 84, 43": "accent",
  "138, 66, 33": "accentDeep",
  "122, 56, 26": "accentDeep",
  "201, 138, 99": "accentSoft",
  "184, 147, 90": "gold",
  "216, 192, 143": "goldSoft",
  "232, 202, 150": "goldSoft",
  "92, 60, 14": "goldDeep",
  "59, 42, 32": "ink",
  "123, 104, 91": "muted",
  "90, 52, 28": "shadow",
};

const TEMPLATES = {
  royalty: {
    radius: { 26: 4, 22: 4, 19: 2, 18: 4, 16: 2, 12: 2 },
    title: "Modern Royalty",
    blurb:
      "White satin, soft greys and antique gold; classic and formal,\n   with fine double rules and square corners.",
    p: {
      canvas: "#f7f7f7",
      canvasDeep: "#eeeeee",
      paper: "#fcfcfc",
      paperHi: "#ffffff",
      sand: "#e6e6e3",
      accent: "#7a5f1e",
      accentHi: "#8e7027",
      accentDeep: "#5a4313",
      accentSoft: "#b8933a",
      blush: "#f2efe6",
      gold: "#b8933a",
      goldSoft: "#dcc78f",
      goldDeep: "#5a4313",
      goldHi: "#f6e7b8",
      ink: "#1c1c1c",
      muted: "#5e5e5e",
      shadow: "#2a2620",
    },
  },
  garden: {
    radius: { 26: 8, 22: 8, 19: 5, 18: 8, 16: 6, 12: 6 },
    title: "Garden Romance",
    blurb:
      "Sage linen, soft blooms and rose gold; an arched portrait and a\n   garden-party lightness.",
    p: {
      canvas: "#f3f4ee",
      canvasDeep: "#e5e9de",
      paper: "#fcfcfa",
      paperHi: "#ffffff",
      sand: "#dfe4d6",
      accent: "#7e4f46",
      accentHi: "#946257",
      accentDeep: "#5e3a33",
      accentSoft: "#b9877a",
      blush: "#ebdada",
      gold: "#b9877a",
      goldSoft: "#d9bab0",
      goldDeep: "#7e4f46",
      goldHi: "#ebdada",
      ink: "#2b3125",
      muted: "#5f6b50",
      shadow: "#2f3527",
    },
  },
  lace: {
    title: "Heirloom Lace",
    blurb:
      "Blush satin, pearls and lace; an oval portrait inside a stitched\n   lace border and gold pill buttons.",
    p: {
      canvas: "#fbf6f5",
      canvasDeep: "#f5ebeb",
      paper: "#fffefd",
      paperHi: "#ffffff",
      sand: "#efe1e1",
      accent: "#7e4f46",
      accentHi: "#946257",
      accentDeep: "#5e3a33",
      accentSoft: "#b9877a",
      blush: "#f3dcdc",
      gold: "#b8933a",
      goldSoft: "#dcc78f",
      goldDeep: "#7a5f1e",
      goldHi: "#f6e7b8",
      ink: "#1c1c1c",
      muted: "#5e5e5e",
      shadow: "#4a2a2a",
    },
  },
  coast: {
    radius: { 26: 20, 22: 18, 19: 14, 18: 16, 16: 12, 12: 10 },
    title: "Watercolour Coast",
    blurb:
      "Linen white, sea-glass washes and silver; a polaroid portrait\n   and soft rounded cards.",
    p: {
      canvas: "#f8fbfb",
      canvasDeep: "#e6eff0",
      paper: "#ffffff",
      paperHi: "#ffffff",
      sand: "#d6e3e3",
      accent: "#3e6669",
      accentHi: "#4d7a7d",
      accentDeep: "#2b4a4c",
      accentSoft: "#7fa3a6",
      blush: "#e6eff0",
      gold: "#9ea6ac",
      goldSoft: "#d3d8dc",
      goldDeep: "#6e767c",
      goldHi: "#ffffff",
      ink: "#24393b",
      muted: "#526769",
      shadow: "#1f3335",
    },
  },
  midnight: {
    radius: { 26: 0, 22: 0, 19: 0, 18: 0, 16: 0, 12: 0 },
    title: "Midnight Editorial",
    blurb:
      "A wedding magazine: white paper, midnight navy ink and gold foil,\n   Playfair Display headlines and square edges.",
    p: {
      canvas: "#fcfcfc",
      canvasDeep: "#e6e9ef",
      paper: "#ffffff",
      paperHi: "#ffffff",
      sand: "#d9dde5",
      accent: "#18213a",
      accentHi: "#24305a",
      accentDeep: "#0d1428",
      accentSoft: "#5b6478",
      blush: "#e6e9ef",
      gold: "#b8933a",
      goldSoft: "#dcc78f",
      goldDeep: "#5a4313",
      goldHi: "#f6e7b8",
      ink: "#18213a",
      muted: "#5b6478",
      shadow: "#0d1428",
    },
  },
};

const foil = (p) =>
  `linear-gradient(165deg, ${p.goldDeep} 14%, ${p.gold} 34%, ${p.goldHi} 50%, ${p.gold} 66%, ${p.goldDeep} 86%)`;

for (const [slug, t] of Object.entries(TEMPLATES)) {
  let css = src;
  const gatefoldAt = css.indexOf(
    "/* --------------------------------------------- seal & gatefold opening -- */",
  );
  const head = css.slice(0, gatefoldAt);
  const tail = css.slice(gatefoldAt);
  const swap = (s) =>
    s
      .replace(/#[0-9a-fA-F]{6}\b/g, (h) => {
        const role = HEX_ROLE[h.toLowerCase()];
        return role ? t.p[role] : h;
      })
      .replace(/rgba\((\d+, \d+, \d+)/g, (m, rgb) => {
        const role = RGB_ROLE[rgb];
        return role ? `rgba(${hexToRgb(t.p[role])}` : m;
      })
      .split(".invitation-terracotta")
      .join(`.invitation-${slug}`)
      .split(".opening-page--terracotta")
      .join(`.opening-page--${slug}`);
  css = swap(head) + swap(tail);
  css = css.replace(
    /VOWS invitation — Terracotta & Gold\n   Warm ivory paper, terracotta and antique gold; serif capitals with script\n   accents, fine gold sprigs and a small heart on every divider\./,
    `VOWS invitation — ${t.title}\n   ${t.blurb}\n   Generated by scripts/templates/make-figma-templates.cjs from terracotta;\n   colours from Figma "04 — Templates".`,
  );
  // corner radii: terracotta's soft cards → the template's own (Figma radius tokens)
  if (t.radius) {
    css = css.replace(/border-radius: (\d+)px;/g, (m, px) =>
      t.radius[px] !== undefined ? `border-radius: ${t.radius[px]}px;` : m,
    );
  }
  // metallic foil buttons, as in Figma
  css = css.replace(/--foil-gradient: [^;]+;/, `--foil-gradient: ${foil(t.p)};`);
  const extras = fs.readFileSync(path.join(__dirname, "extras", `${slug}.css`), "utf8");
  css += "\n" + extras;
  fs.writeFileSync(path.join(OUT, `invitation-${slug}.css`), css);
  console.log("wrote", slug, css.split("\n").length, "lines");
}
