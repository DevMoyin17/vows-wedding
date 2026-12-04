/**
 * Every surface detail of the envelope is drawn here, in code: paper grain,
 * the lace trim, the wax seal's stamp, the invitation card, rose petals.
 * Nothing is baked from a photo, so each one takes the template's colours.
 *
 * Height fields are drawn white-on-black and turned into normal maps, so the
 * lights in the scene shade the relief (lace threads, the pressed monogram).
 *
 * Browser only: every function draws on a <canvas>.
 */
import * as THREE from "three";
import { fontFamily } from "../../lib/fonts";

const canvas = (w: number, h: number): HTMLCanvasElement => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
};

const ctx2d = (c: HTMLCanvasElement): CanvasRenderingContext2D => {
  const g = c.getContext("2d");
  if (!g) throw new Error("2D canvas is not available");
  return g;
};

// a small deterministic random, so every load draws the same paper
function rng(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** height canvas (red channel) → tangent-space normal map */
function normalFrom(src: HTMLCanvasElement, strength = 2, { wrap = false } = {}) {
  const { width: w, height: h } = src;
  const data = ctx2d(src).getImageData(0, 0, w, h).data;
  const out = canvas(w, h);
  const ctx = ctx2d(out);
  const img = ctx.createImageData(w, h);
  const o = img.data;
  // Neighbour indices are resolved once per row/column (wrap or clamp at the
  // edges), so the per-pixel loop is plain arithmetic: about a million pixels
  // for the seal, which must not hold up the opening.
  const k = strength / 255;
  const col = (x: number) => (wrap ? (x + w) % w : Math.min(w - 1, Math.max(0, x)));
  const row = (y: number) => (wrap ? (y + h) % h : Math.min(h - 1, Math.max(0, y)));
  const left = new Int32Array(w);
  const right = new Int32Array(w);
  for (let x = 0; x < w; x++) {
    left[x] = col(x - 1) * 4;
    right[x] = col(x + 1) * 4;
  }
  for (let y = 0; y < h; y++) {
    const rowC = y * w * 4;
    const rowU = row(y - 1) * w * 4;
    const rowD = row(y + 1) * w * 4;
    for (let x = 0; x < w; x++) {
      const dx = (data[rowC + right[x]!]! - data[rowC + left[x]!]!) * k;
      const dy = (data[rowD + x * 4]! - data[rowU + x * 4]!) * k;
      // canvas y runs down, texture v runs up: n = (-dx, dy, 1), normalised
      const inv = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      const i = rowC + x * 4;
      o[i] = (-dx * inv * 0.5 + 0.5) * 255;
      o[i + 1] = (dy * inv * 0.5 + 0.5) * 255;
      o[i + 2] = (inv * 0.5 + 0.5) * 255;
      o[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return out;
}

const tex = (
  c: HTMLCanvasElement,
  {
    color = false,
    repeat = false,
    aniso = 8,
  }: { color?: boolean; repeat?: boolean; aniso?: number } = {},
) => {
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = aniso;
  return t;
};

/* --------------------------------------------------------------- paper --- */

/**
 * Laid paper: soft fibres and a faint tooth. `wash` adds watercolour blooms
 * (Watercolour Coast). Returns a colour map and a normal map that tile.
 */
export function paperTextures({ color, wash }: { color?: string; wash?: string } = {}, seed = 7) {
  const S = 512;
  const r = rng(seed);
  const hgt = canvas(S, S);
  const h = ctx2d(hgt);
  h.fillStyle = "#808080";
  h.fillRect(0, 0, S, S);
  // tooth
  const id = h.getImageData(0, 0, S, S);
  for (let i = 0; i < id.data.length; i += 4) {
    const v = 128 + (r() - 0.5) * 22;
    id.data[i] = id.data[i + 1] = id.data[i + 2] = v;
  }
  h.putImageData(id, 0, 0);
  // fibres, drawn three times over so they wrap
  h.lineCap = "round";
  for (let i = 0; i < 900; i++) {
    const x = r() * S;
    const y = r() * S;
    const a = r() * Math.PI * 2;
    const len = 6 + r() * 26;
    const bright = r() < 0.5;
    h.strokeStyle = bright
      ? `rgba(255,255,255,${0.05 + r() * 0.08})`
      : `rgba(0,0,0,${0.04 + r() * 0.06})`;
    h.lineWidth = 0.6 + r() * 1.1;
    for (const ox of [-S, 0, S])
      for (const oy of [-S, 0, S]) {
        h.beginPath();
        h.moveTo(x + ox, y + oy);
        h.quadraticCurveTo(
          x + ox + Math.cos(a + 0.6) * len * 0.5,
          y + oy + Math.sin(a + 0.6) * len * 0.5,
          x + ox + Math.cos(a) * len,
          y + oy + Math.sin(a) * len,
        );
        h.stroke();
      }
  }
  const normalMap = tex(normalFrom(hgt, 1.6, { wrap: true }), { repeat: true });

  const col = canvas(S, S);
  const c = ctx2d(col);
  c.fillStyle = color || "#ffffff";
  c.fillRect(0, 0, S, S);
  // a whisper of the fibres in the colour too
  c.globalAlpha = 0.18;
  c.globalCompositeOperation = "overlay";
  c.drawImage(hgt, 0, 0);
  c.globalCompositeOperation = "source-over";
  c.globalAlpha = 1;
  if (wash) {
    for (let i = 0; i < 9; i++) {
      const x = r() * S;
      const y = r() * S;
      const rad = 60 + r() * 140;
      for (const ox of [-S, 0, S])
        for (const oy of [-S, 0, S]) {
          const g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
          g.addColorStop(0, `${wash}66`);
          g.addColorStop(0.7, `${wash}22`);
          g.addColorStop(1, `${wash}00`);
          c.fillStyle = g;
          c.fillRect(0, 0, S, S);
        }
    }
  }
  const map = tex(col, { color: true, repeat: true });
  return { map, normalMap };
}

/* ---------------------------------------------------------------- lace --- */

/**
 * One repeat of the lace trim, tiling along its length (drawn at 2× for
 * crisp threads): a corded heading (top), a net ground with a row of large
 * daisies, leaves and buds, and a scalloped edge with picots (bottom).
 *
 *  - alphaMap: the lace's silhouette (the holes in the net)
 *  - map: thread shading — the open net reads greyer, the solid motifs
 *    whiter, with the petals' stitched veins drawn in
 *  - normalMap: the relief of the threads, for the scene's lights
 */
export function laceTextures() {
  const K = 2; // drawing scale
  const W = 1024;
  const H = 256;
  const P = 128; // scallop pitch
  const top = 30;
  const scY = 178; // scallop centres
  const scR = 58;
  const each = (fn: (x: number) => void) => {
    for (let x = -P; x <= W + P; x += P) fn(x);
  };

  const sil = canvas(W * K, H * K); // white = thread
  const det = canvas(W * K, H * K); // dark = stitched detail
  const s = ctx2d(sil);
  const d = ctx2d(det);
  s.scale(K, K);
  d.scale(K, K);
  s.fillStyle = "#000";
  s.fillRect(0, 0, W, H);

  // net ground, kept inside the heading and the scallops
  s.save();
  s.beginPath();
  s.rect(-10, top, W + 20, scY - top);
  each((x) => {
    s.moveTo(x + P / 2 + scR, scY);
    s.arc(x + P / 2, scY, scR, 0, Math.PI);
  });
  s.clip();
  s.strokeStyle = "rgba(255,255,255,0.85)";
  s.lineWidth = 1.7;
  for (let k = -H; k < W + H; k += 9) {
    s.beginPath();
    s.moveTo(k, top);
    s.lineTo(k + H, top + H);
    s.moveTo(k, top);
    s.lineTo(k - H, top + H);
    s.stroke();
  }
  s.restore();

  // heading: corded band with a running stitch
  s.fillStyle = "#fff";
  s.fillRect(-10, top - 14, W + 20, 13);
  s.strokeStyle = "#fff";
  s.lineWidth = 3;
  s.beginPath();
  for (let x = 0; x <= W; x += 10) {
    s.moveTo(x, top);
    s.lineTo(x + 5, top + 8);
    s.lineTo(x + 10, top);
  }
  s.stroke();
  d.fillStyle = "#000";
  for (let x = 0; x < W; x += 14) d.fillRect(x, top - 9.5, 8, 2.4);

  // scalloped edge: heavy cord, inner rim, picots, a fan of petals
  each((x) => {
    const cx = x + P / 2;
    s.strokeStyle = "#fff";
    s.lineWidth = 11;
    s.beginPath();
    s.arc(cx, scY, scR, 0.02, Math.PI - 0.02);
    s.stroke();
    s.lineWidth = 4;
    s.beginPath();
    s.arc(cx, scY, scR - 17, 0.12, Math.PI - 0.12);
    s.stroke();
    d.strokeStyle = "#000";
    d.lineWidth = 1.4;
    d.beginPath();
    d.arc(cx, scY, scR, 0.05, Math.PI - 0.05);
    d.stroke();
    s.fillStyle = "#fff";
    for (let a = 0.1; a < Math.PI; a += Math.PI / 10) {
      s.beginPath();
      s.arc(cx + Math.cos(a) * (scR + 9), scY + Math.sin(a) * (scR + 9), 5, 0, Math.PI * 2);
      s.fill();
    }
    for (let a = 0.45; a < Math.PI - 0.3; a += 0.45) {
      const px = cx + Math.cos(a) * (scR - 31);
      const py = scY + Math.sin(a) * (scR - 31);
      s.save();
      s.translate(px, py);
      s.rotate(a);
      s.beginPath();
      s.ellipse(0, 0, 9, 4.5, 0, 0, Math.PI * 2);
      s.fill();
      s.restore();
    }
  });

  const layers: [CanvasRenderingContext2D, boolean][] = [
    [s, true],
    [d, false],
  ];

  // big daisies (the Figma lace reads as a row of flowers), leaves, buds
  const daisy = (cx: number, cy: number, R: number) => {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.3;
      const px = cx + Math.cos(a) * R * 0.56;
      const py = cy + Math.sin(a) * R * 0.56;
      for (const [g, fill] of layers) {
        g.save();
        g.translate(px, py);
        g.rotate(a);
        g.beginPath();
        g.ellipse(0, 0, R * 0.56, R * 0.33, 0, 0, Math.PI * 2);
        if (fill) {
          g.fillStyle = "#fff";
          g.fill();
        } else {
          g.strokeStyle = "#000";
          g.lineWidth = 1.6;
          g.stroke();
          g.beginPath();
          g.moveTo(-R * 0.4, 0);
          g.lineTo(R * 0.38, 0);
          g.stroke();
        }
        g.restore();
      }
    }
    s.fillStyle = "#fff";
    s.beginPath();
    s.arc(cx, cy, R * 0.3, 0, Math.PI * 2);
    s.fill();
    d.strokeStyle = "#000";
    d.lineWidth = 2;
    d.beginPath();
    d.arc(cx, cy, R * 0.3, 0, Math.PI * 2);
    d.stroke();
    d.fillStyle = "#000";
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      d.beginPath();
      d.arc(cx + Math.cos(a) * R * 0.15, cy + Math.sin(a) * R * 0.15, 2.2, 0, Math.PI * 2);
      d.fill();
    }
  };
  const leaf = (cx: number, cy: number, a: number) => {
    for (const [g, fill] of layers) {
      g.save();
      g.translate(cx, cy);
      g.rotate(a);
      g.beginPath();
      g.ellipse(0, 0, 20, 8, 0, 0, Math.PI * 2);
      if (fill) {
        g.fillStyle = "#fff";
        g.fill();
      } else {
        g.strokeStyle = "#000";
        g.lineWidth = 1.3;
        g.stroke();
        g.beginPath();
        g.moveTo(-16, 0);
        g.lineTo(16, 0);
        for (let k = -10; k <= 10; k += 5) {
          g.moveTo(k, 0);
          g.lineTo(k + 4, -5);
          g.moveTo(k, 0);
          g.lineTo(k + 4, 5);
        }
        g.stroke();
      }
      g.restore();
    }
  };
  for (let x = -2 * P; x <= W + 2 * P; x += 2 * P) {
    daisy(x + P, 104, 62);
    leaf(x + 2 * P - 22, 76, -0.7);
    leaf(x + 2 * P + 22, 76, 0.7 + Math.PI);
    s.fillStyle = "#fff";
    s.beginPath();
    s.arc(x + 2 * P, 120, 12, 0, Math.PI * 2);
    s.fill();
    d.strokeStyle = "#000";
    d.lineWidth = 1.6;
    d.beginPath();
    d.arc(x + 2 * P, 120, 12, 0, Math.PI * 2);
    d.stroke();
  }

  // colour: open net greyer, solid motifs whiter, stitched details darker
  const col = canvas(W * K, H * K);
  const c = ctx2d(col);
  c.filter = "blur(3px)";
  c.drawImage(sil, 0, 0);
  c.filter = "none";
  c.globalCompositeOperation = "screen";
  c.fillStyle = "rgb(210,205,198)"; // thinnest thread never darker than this
  c.fillRect(0, 0, W * K, H * K);
  c.globalCompositeOperation = "multiply";
  c.globalAlpha = 0.4;
  c.drawImage(det, 0, 0);
  c.globalAlpha = 1;
  c.globalCompositeOperation = "source-over";
  const map = tex(col, { color: true, aniso: 16 });
  map.wrapS = THREE.RepeatWrapping;

  const alphaMap = tex(sil, { aniso: 16 });
  alphaMap.wrapS = THREE.RepeatWrapping;

  // relief: threads rounded, stitched details sunk
  const rel = canvas(W * K, H * K);
  const r = ctx2d(rel);
  r.filter = "blur(2.5px)";
  r.drawImage(sil, 0, 0);
  r.filter = "blur(1px)";
  r.globalCompositeOperation = "multiply";
  r.globalAlpha = 0.5;
  r.drawImage(det, 0, 0);
  const normalMap = tex(normalFrom(rel, 4), { aniso: 16 });
  normalMap.wrapS = THREE.RepeatWrapping;
  return { map, alphaMap, normalMap, aspect: W / H };
}

/* ---------------------------------------------------------------- seal --- */

/**
 * The stamp pressed into the wax: a raised lip, the pressed field, a ring of
 * lace scallops and the couple's monogram. Covers [-S, S] of the seal's top
 * face (see EnvelopeScene's Seal for the UV mapping).
 *
 * `family` is a full CSS font-family list (next/font renames families, so
 * the default reads the real list from the page at runtime).
 */
export function sealTextures(
  initials = "DM",
  family: string = fontFamily("display"),
  emblem: "monogram" | "floral" = "monogram",
) {
  const N = 1024;
  const c = canvas(N, N);
  const g = ctx2d(c);
  const m = N / 2;
  const R = N * 0.4; // the seal's radius in this canvas (S = R / 0.8)

  // the wax: dome-ish, the stamp's field pressed down inside the lip
  const grad = g.createRadialGradient(m, m, 0, m, m, R * 1.25);
  grad.addColorStop(0, "#5a5a5a");
  grad.addColorStop(0.6, "#5a5a5a");
  grad.addColorStop(0.64, "#9a9a9a");
  grad.addColorStop(0.7, "#bdbdbd");
  grad.addColorStop(0.8, "#8a8a8a");
  grad.addColorStop(1, "#606060");
  g.fillStyle = grad;
  g.fillRect(0, 0, N, N);

  // wax ripple
  const r = rng(11);
  for (let i = 0; i < 260; i++) {
    const x = r() * N;
    const y = r() * N;
    const rr = 6 + r() * 30;
    const gg = g.createRadialGradient(x, y, 0, x, y, rr);
    const v = r() < 0.5 ? "255,255,255" : "0,0,0";
    gg.addColorStop(0, `rgba(${v},0.05)`);
    gg.addColorStop(1, `rgba(${v},0)`);
    g.fillStyle = gg;
    g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }

  g.save();
  g.filter = "blur(2px)";
  // fine ring inside the field
  g.strokeStyle = "#8c8c8c";
  g.lineWidth = 6;
  g.beginPath();
  g.arc(m, m, R * 0.6, 0, Math.PI * 2);
  g.stroke();
  // ring of lace scallops
  const n = 26;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const x = m + Math.cos(a) * R * 0.66;
    const y = m + Math.sin(a) * R * 0.66;
    g.lineWidth = 5;
    g.beginPath();
    g.arc(x, y, R * 0.07, a - Math.PI / 2, a + Math.PI / 2);
    g.stroke();
    g.fillStyle = "#8c8c8c";
    g.beginPath();
    g.arc(m + Math.cos(a) * R * 0.71, m + Math.sin(a) * R * 0.71, 4, 0, Math.PI * 2);
    g.fill();
  }
  if (emblem === "floral") {
    drawRose(g, m, m, R);
  } else {
    // monogram: two letters overlapped
    const a = initials[0] || "";
    const b = initials[1] || "";
    g.fillStyle = "#b4b4b4";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `600 ${R * 0.78}px ${family}`;
    g.fillText(a, m - R * 0.13, m - R * 0.04);
    g.fillText(b, m + R * 0.15, m + R * 0.08);
  }
  g.restore();

  const normalMap = tex(normalFrom(c, 5));

  // brighter where the wax is raised (the lip, the letters): a roughness map
  const rough = canvas(N, N);
  const q = ctx2d(rough);
  q.fillStyle = "#6a6a6a";
  q.fillRect(0, 0, N, N);
  q.globalAlpha = 0.5;
  q.globalCompositeOperation = "difference";
  q.drawImage(c, 0, 0);
  const roughnessMap = tex(rough);
  return { normalMap, roughnessMap, coverage: 1.25 };
}

/** a pressed rose with two leaves and a stem, raised (light) on the wax */
function drawRose(g: CanvasRenderingContext2D, cx: number, cy: number, R: number) {
  g.save();
  g.lineCap = "round";
  g.lineJoin = "round";
  g.strokeStyle = "#b4b4b4";
  g.fillStyle = "#a8a8a8";
  const rose = R * 0.3;
  const y0 = cy - R * 0.1;
  // outer petals: five overlapping cups
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    g.beginPath();
    g.ellipse(
      cx + Math.cos(a) * rose * 0.55,
      y0 + Math.sin(a) * rose * 0.55,
      rose * 0.62,
      rose * 0.46,
      a,
      0,
      Math.PI * 2,
    );
    g.fill();
  }
  // the spiral heart
  g.lineWidth = R * 0.045;
  g.beginPath();
  for (let t = 0; t < Math.PI * 5; t += 0.08) {
    const r = (rose * 0.62 * t) / (Math.PI * 5);
    const x = cx + Math.cos(t) * r;
    const y = y0 + Math.sin(t) * r * 0.9;
    if (t === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.strokeStyle = "#6e6e6e";
  g.stroke();
  // stem and leaves
  g.strokeStyle = "#b4b4b4";
  g.lineWidth = R * 0.05;
  g.beginPath();
  g.moveTo(cx, y0 + rose * 0.9);
  g.quadraticCurveTo(cx - R * 0.04, cy + R * 0.32, cx + R * 0.02, cy + R * 0.5);
  g.stroke();
  for (const side of [-1, 1]) {
    g.beginPath();
    g.ellipse(cx + side * R * 0.2, cy + R * 0.3, R * 0.17, R * 0.075, side * -0.6, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

/**
 * Flower artwork drawn on white (the CSS uses it with a blend mode): the
 * white becomes transparent so the flowers lie on the satin and the paper.
 */
export function floralTexture(img: HTMLImageElement): THREE.Texture {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const c = canvas(w, h);
  const g = ctx2d(c);
  g.drawImage(img, 0, 0, w, h);
  const data = g.getImageData(0, 0, w, h);
  const p = data.data;
  // the background is whatever fills the corners (white for most, dark for some)
  const bg = [0, 1, 2].map((k) => (p[k]! + p[(w - 1) * 4 + k]! + p[(h - 1) * w * 4 + k]!) / 3);
  for (let i = 0; i < p.length; i += 4) {
    const dist = Math.max(
      Math.abs(p[i]! - bg[0]!),
      Math.abs(p[i + 1]! - bg[1]!),
      Math.abs(p[i + 2]! - bg[2]!),
    );
    // close to the background is clear, the flowers are opaque
    p[i + 3] = Math.max(0, Math.min(255, (dist - 34) * 3));
  }
  g.putImageData(data, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/* ---------------------------------------------------------------- card --- */

export type CardWords = { over: string; names: string[]; request: string; date: string };
/** Full CSS font-family lists (see fontFamily()). */
export type CardFonts = { display: string; body: string; script?: string };

/**
 * The invitation card's printed face, laid out like the Figma "Card reveal"
 * card (op-card__text): a gold rule inset from the edge and the wording.
 */
export function cardTexture(
  {
    paper,
    border,
    inks,
  }: { paper: string; border: string; inks: [string, string, string, string] },
  words: CardWords,
  fonts: CardFonts,
) {
  const W = 1430;
  const H = Math.round(W / 0.7136);
  const c = canvas(W, H);
  const g = ctx2d(c);
  g.fillStyle = paper;
  g.fillRect(0, 0, W, H);
  // paper tooth
  const r = rng(5);
  for (let i = 0; i < 4200; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.018)" : "rgba(255,255,255,0.4)";
    g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2);
  }
  // gold rule, 30/563 of the width in from the edge
  const inset = W * (30 / 563);
  g.strokeStyle = border;
  g.lineWidth = W * 0.0042;
  g.strokeRect(inset, inset, W - inset * 2, H - inset * 2);

  const [over, names, request, date] = inks;
  const u = W / 100; // 1% of the card's width
  const left = W * 0.1399;
  const width = W * 0.711;
  const cx = left + width / 2;
  let y = H * 0.2369;
  g.textAlign = "center";
  g.textBaseline = "top";

  // canvas letter-spacing where supported, else plain
  const spacing = g as CanvasRenderingContext2D & { letterSpacing?: string };
  const spaced = (text: string, track: number) => {
    if ("letterSpacing" in g) spacing.letterSpacing = `${track}px`;
    g.fillText(text, cx + track / 2, y);
    if ("letterSpacing" in g) spacing.letterSpacing = "0px";
  };
  const spacedWidth = (text: string, track: number) => {
    if ("letterSpacing" in g) spacing.letterSpacing = `${track}px`;
    // (where letter-spacing isn't supported it isn't drawn either)
    const w = g.measureText(text).width;
    if ("letterSpacing" in g) spacing.letterSpacing = "0px";
    return w;
  };
  /**
   * The text on one line if it fits the column with room to spare (it never
   * runs to the gold rule), else on two lines split where they are most even.
   */
  const fitLines = (text: string, track: number): string[] => {
    const room = width * 0.92;
    if (spacedWidth(text, track) <= room) return [text];
    const ws = text.split(" ");
    let best: string[] = [text];
    let bestW = Infinity;
    for (let i = 1; i < ws.length; i++) {
      const pair = [ws.slice(0, i).join(" "), ws.slice(i).join(" ")];
      const w = Math.max(...pair.map((p) => spacedWidth(p, track)));
      if (w < bestW) {
        bestW = w;
        best = pair;
      }
    }
    return best;
  };

  g.fillStyle = over;
  g.font = `500 ${4.49 * u}px ${fonts.body}`;
  {
    const track = 0.81 * u;
    const lines = fitLines(words.over.toUpperCase(), track);
    // a two-line overline still has to fit: shrink it if the longer line doesn't
    const widest = Math.max(...lines.map((l) => spacedWidth(l, track)));
    if (widest > width * 0.92) {
      g.font = `500 ${(4.49 * u * width * 0.92) / widest}px ${fonts.body}`;
    }
    lines.forEach((l, i) => {
      spaced(l, track);
      if (i < lines.length - 1) y += 6.2 * u;
    });
  }
  y += 6.53 * u + 5.7 * u;

  g.fillStyle = names;
  g.font = `400 ${13.9 * u}px ${fonts.display}`;
  for (const line of words.names) {
    g.fillText(line, cx, y + 1.2 * u);
    y += 16.3 * u;
  }
  y += 5.7 * u;

  g.fillStyle = request;
  g.font = `italic 400 ${8.16 * u}px ${fonts.display}`;
  // wrap the request line to the text column
  const wordsOf = words.request.split(" ");
  let line = "";
  const lines: string[] = [];
  for (const w of wordsOf) {
    const t = line ? `${line} ${w}` : w;
    if (g.measureText(t).width > width && line) {
      lines.push(line);
      line = w;
    } else line = t;
  }
  lines.push(line);
  for (const l of lines) {
    g.fillText(l, cx, y);
    y += 10.6 * u;
  }
  y += 5.7 * u;

  g.fillStyle = date;
  g.font = `500 ${4.49 * u}px ${fonts.body}`;
  spaced(words.date.toUpperCase(), 0.81 * u);

  const t = tex(c, { color: true, aniso: 16 });
  return { map: t, aspect: W / H };
}

/* -------------------------------------------------------------- petals --- */

/** a rose petal: deeper at the tip, paler at the base, with faint veins */
export function petalTexture(color: string) {
  const N = 256;
  const c = canvas(N, N);
  const g = ctx2d(c);
  const shape = () => {
    g.beginPath();
    g.moveTo(N / 2, N * 0.96);
    g.bezierCurveTo(N * 0.06, N * 0.7, N * 0.02, N * 0.12, N * 0.34, N * 0.06);
    g.quadraticCurveTo(N / 2, N * 0.14, N * 0.66, N * 0.06);
    g.bezierCurveTo(N * 0.98, N * 0.12, N * 0.94, N * 0.7, N / 2, N * 0.96);
    g.closePath();
  };
  shape();
  const grad = g.createLinearGradient(0, N, 0, 0);
  grad.addColorStop(0, "#fbf3ef");
  grad.addColorStop(0.35, color);
  grad.addColorStop(1, color);
  g.fillStyle = grad;
  g.fill();
  g.save();
  shape();
  g.clip();
  g.strokeStyle = "rgba(255,255,255,0.25)";
  g.lineWidth = 1.2;
  for (let i = -5; i <= 5; i++) {
    g.beginPath();
    g.moveTo(N / 2, N * 0.95);
    g.quadraticCurveTo(N / 2 + i * 10, N * 0.5, N / 2 + i * 22, N * 0.05);
    g.stroke();
  }
  // a soft darker rim
  g.lineWidth = 10;
  g.strokeStyle = "rgba(160,60,80,0.10)";
  shape();
  g.stroke();
  g.restore();
  return tex(c, { color: true });
}

/* ----------------------------------------------------------- botanicals --- */

/**
 * Dried gypsophila (baby's breath): a stem branching into fine stalks, each
 * ending in a cloud of tiny five-petal flowers. Drawn on a transparent
 * canvas from (x, y) towards `angle` (radians, 0 = right, −π/2 = up).
 */
export function drawGypsophila(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  len: number,
  angle: number,
  {
    stem,
    flower,
    seed = 1,
    bloom = 1,
    shade = null,
  }: {
    stem: string;
    flower: string;
    seed?: number;
    /** the florets' size (1 = natural) */
    bloom?: number;
    /** a soft shadow under the florets, so white flowers read on pale paper */
    shade?: string | null;
  },
) {
  const r = rng(seed);
  const lw = Math.max(0.8, len / 300);
  const branch = (x0: number, y0: number, a: number, l: number, depth: number) => {
    const bend = (r() - 0.5) * 0.5;
    const x1 = x0 + Math.cos(a) * l;
    const y1 = y0 + Math.sin(a) * l;
    g.strokeStyle = stem;
    g.lineWidth = lw * (depth === 0 ? 1.6 : 1);
    g.beginPath();
    g.moveTo(x0, y0);
    g.quadraticCurveTo(
      x0 + Math.cos(a + bend) * l * 0.55,
      y0 + Math.sin(a + bend) * l * 0.55,
      x1,
      y1,
    );
    g.stroke();
    if (depth >= 2) {
      const n = 7 + Math.floor(r() * 6);
      for (let i = 0; i < n; i++) {
        const fx = x1 + (r() - 0.5) * l * 0.7;
        const fy = y1 + (r() - 0.5) * l * 0.7;
        const fr = lw * (2.6 + r() * 2.2) * bloom;
        g.save();
        if (shade) {
          g.shadowColor = shade;
          g.shadowBlur = fr * 0.9;
          g.shadowOffsetY = fr * 0.25;
        }
        g.fillStyle = flower;
        for (let p = 0; p < 5; p++) {
          const pa = (p / 5) * Math.PI * 2 + r();
          g.beginPath();
          g.arc(
            fx + Math.cos(pa) * fr * 0.7,
            fy + Math.sin(pa) * fr * 0.7,
            fr * 0.62,
            0,
            Math.PI * 2,
          );
          g.fill();
        }
        g.restore();
        g.fillStyle = "rgba(120,90,60,0.35)";
        g.beginPath();
        g.arc(fx, fy, fr * 0.3, 0, Math.PI * 2);
        g.fill();
      }
      return;
    }
    const kids = depth === 0 ? 5 : 3;
    for (let i = 0; i < kids; i++) {
      const t = 0.35 + (i / kids) * 0.65;
      const bx = x0 + (x1 - x0) * t;
      const by = y0 + (y1 - y0) * t;
      const side = i % 2 ? 1 : -1;
      branch(bx, by, a + side * (0.35 + r() * 0.45), l * (0.42 + r() * 0.2), depth + 1);
    }
    branch(x1, y1, a + (r() - 0.5) * 0.4, l * 0.35, depth + 2);
  };
  g.save();
  g.lineCap = "round";
  branch(x, y, angle, len * 0.55, 0);
  g.restore();
}

/** a sprig of baby's breath on a transparent canvas, tucked under a bow */
export function sprigTexture(flower: string) {
  const W = 512;
  const H = 768;
  const c = canvas(W, H);
  const g = ctx2d(c);
  g.shadowColor = "rgba(60,30,20,0.25)";
  g.shadowBlur = 6;
  g.shadowOffsetY = 3;
  drawGypsophila(g, W * 0.42, H * 0.98, H * 1.1, -Math.PI / 2 + 0.12, {
    stem: "#8b9a6a",
    flower,
    seed: 4,
  });
  drawGypsophila(g, W * 0.5, H * 0.98, H * 0.9, -Math.PI / 2 - 0.35, {
    stem: "#8b9a6a",
    flower: "#f3d6d9",
    seed: 9,
  });
  return { map: tex(c, { color: true }), aspect: W / H };
}

/** words in script on a transparent canvas (the names printed on a flap) */
export function scriptTexture(lines: string[], color: string) {
  const W = 1024;
  const H = 512;
  const c = canvas(W, H);
  const g = ctx2d(c);
  g.fillStyle = color;
  g.textAlign = "center";
  g.textBaseline = "middle";
  const family = fontFamily("script");
  const size = lines.length > 1 ? 150 : 170;
  g.font = `400 ${size}px ${family}`;
  const widest = Math.max(...lines.map((l) => g.measureText(l).width));
  const k = Math.min(1, (W * 0.92) / widest);
  g.font = `400 ${size * k}px ${family}`;
  lines.forEach((l, i) => {
    g.fillText(l, W / 2, H / 2 + (i - (lines.length - 1) / 2) * size * k * 0.95);
  });
  return { map: tex(c, { color: true }), aspect: W / H };
}

/** paper with a fine grain, for the portrait cards */
function paperFill(g: CanvasRenderingContext2D, W: number, H: number, color: string, seed = 5) {
  g.fillStyle = color;
  g.fillRect(0, 0, W, H);
  const r = rng(seed);
  for (let i = 0; i < 5200; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.02)" : "rgba(255,255,255,0.45)";
    g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2);
  }
}

/** letter-spaced capitals, centred on x */
function spacedText(
  g: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  track: number,
) {
  const sp = g as CanvasRenderingContext2D & { letterSpacing?: string };
  const has = "letterSpacing" in g;
  if (has) sp.letterSpacing = `${track}px`;
  g.fillText(text, x + (has ? track / 2 : 0), y);
  if (has) sp.letterSpacing = "0px";
}

/** the names on a card, the first and the second (without its "& ") */
const twoNames = (words: CardWords): [string, string] => [
  words.names[0] ?? "",
  (words.names[1] ?? "").replace(/^&\s*/, ""),
];

/**
 * The tall card inside the Velvet wrap: the date in huge faint numerals
 * behind the wording, dried sprigs at its corners, a gold rule.
 */
export function wrapCardTexture(words: CardWords, fonts: CardFonts) {
  const W = 1200;
  const H = 2000;
  const c = canvas(W, H);
  const g = ctx2d(c);
  paperFill(g, W, H, "#f6ece2");
  const u = W / 100;
  const cx = W * 0.58;
  const nums = words.date.split(/[^0-9]+/).filter(Boolean);
  const big = nums.length === 3 ? [nums[0]!, nums[1]!, nums[2]!.slice(-2)] : nums;
  g.fillStyle = "rgba(122,74,64,0.1)";
  g.textAlign = "right";
  g.textBaseline = "top";
  g.font = `300 ${34 * u}px ${fonts.display}`;
  big.forEach((n, i) => g.fillText(n, W * 0.95, H * 0.05 + i * 27 * u));

  const sprig = { stem: "#9a7a5f", flower: "#fffdf8", shade: "rgba(110,70,50,0.45)", bloom: 1.2 };
  drawGypsophila(g, W * 0.99, H * 0.01, W * 0.8, Math.PI * 0.78, { ...sprig, seed: 3 });
  drawGypsophila(g, W * 0.97, H * 0.995, W * 0.75, -Math.PI * 0.74, { ...sprig, seed: 6 });
  drawGypsophila(g, W * 0.02, H * 0.86, W * 0.55, -Math.PI * 0.3, { ...sprig, seed: 8 });

  const ink = "#4a1520";
  const soft = "#6e4b45";
  const [first, second] = twoNames(words);
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  g.fillStyle = soft;
  g.font = `500 ${3.1 * u}px ${fonts.body}`;
  spacedText(g, "TOGETHER", cx, H * 0.37, 0.7 * u);
  spacedText(g, "WITH THEIR FAMILIES", cx, H * 0.392, 0.7 * u);
  const fit = (text: string, size: number) => {
    g.font = `500 ${size}px ${fonts.display}`;
    return Math.min(size, (size * W * 0.6) / Math.max(1, g.measureText(text).width));
  };
  g.fillStyle = ink;
  g.font = `500 ${fit(first.toUpperCase(), 12 * u)}px ${fonts.display}`;
  g.fillText(first.toUpperCase(), cx, H * 0.47);
  g.font = `italic 400 ${7.5 * u}px ${fonts.display}`;
  g.fillText("and", cx, H * 0.515);
  g.font = `500 ${fit(second.toUpperCase(), 12 * u)}px ${fonts.display}`;
  g.fillText(second.toUpperCase(), cx, H * 0.585);
  g.fillStyle = soft;
  g.font = `500 ${3.1 * u}px ${fonts.body}`;
  spacedText(g, "INVITE YOU TO", cx, H * 0.65, 0.7 * u);
  spacedText(g, "THEIR WEDDING", cx, H * 0.672, 0.7 * u);
  g.fillStyle = ink;
  g.font = `500 ${4 * u}px ${fonts.body}`;
  spacedText(g, words.date.toUpperCase(), cx, H * 0.75, 0.8 * u);
  g.strokeStyle = "rgba(184,144,63,0.55)";
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(W * 0.94, H * 0.5);
  g.lineTo(W * 0.94, H * 0.86);
  g.stroke();
  return { map: tex(c, { color: true, aniso: 16 }), aspect: W / H };
}

/** the sheer vellum band of the Velvet wrap: printed sprigs on a milky sheet */
export function vellumTexture(color: string) {
  const W = 560;
  const H = 2048;
  const c = canvas(W, H);
  const g = ctx2d(c);
  g.fillStyle = color;
  g.globalAlpha = 0.6;
  g.fillRect(0, 0, W, H);
  g.globalAlpha = 1;
  for (let i = 0; i < 7; i++) {
    drawGypsophila(
      g,
      W * (0.15 + (i % 3) * 0.3),
      H * (0.08 + i * 0.13),
      W * 0.55,
      -Math.PI * (0.25 + (i % 2) * 0.5),
      {
        stem: "rgba(140,105,80,0.8)",
        flower: "#fffdf8",
        shade: "rgba(110,70,50,0.35)",
        seed: 30 + i,
        bloom: 0.8,
      },
    );
  }
  return tex(c, { color: true });
}

/** pale gold dried sprigs printed on the Velvet flap (transparent canvas) */
export function flapSprigsTexture() {
  // the flap is nearly the envelope's width (about 1 : 1.9); the sprigs
  // spray in from its hinged edge
  const W = 1080;
  const H = 2048;
  const reach = 600;
  const c = canvas(W, H);
  const g = ctx2d(c);
  const stem = "rgba(214,186,140,0.85)";
  const flower = "rgba(244,226,196,0.95)";
  for (let i = 0; i < 6; i++) {
    drawGypsophila(g, 20, H * (0.1 + i * 0.16), reach, -Math.PI * (0.18 + (i % 3) * 0.1), {
      stem,
      flower,
      seed: 41 + i,
      bloom: 0.45,
    });
  }
  return tex(c, { color: true });
}
