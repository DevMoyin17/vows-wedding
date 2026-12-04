/**
 * Where things sit in the 3D world, derived from the Figma frames so the
 * 3D envelope lands where the design puts it on every screen.
 *
 * World: the envelope lies on the satin in the XY plane, centred on the
 * origin, 3 units wide; +Z points up at the camera, which looks straight
 * down like the Figma photography. Positions given in Figma render pixels
 * (openingGeometry's PORTRAIT / WIDE) are mapped through the render's
 * object-cover onto the canvas, exactly as the old image plates were.
 */
import type { OpeningGeometry, Pt } from "../../lib/openingGeometry";

export const ENV_W = 3;
export const FOV = 26;
const TAN = Math.tan((FOV * Math.PI) / 360);

// layers of paper, bottom to top (world z)
export const Z = {
  satin: -0.02,
  back: 0, // back panel 0 → 0.004
  card: 0.008,
  pocket: 0.011, // front pocket 0.011 → 0.015
  bottomFlap: 0.0155, // 0.0155 → 0.0275 (domed)
  hinge: 0.012, // flap pivot; closed at hinge + FLAP_R, open at hinge − FLAP_R
  flapR: 0.0165,
};

/** the envelope, the seal and the card in world units, for one Figma layout */
export function envelopeDims(G: OpeningGeometry) {
  const k = ENV_W / (G.ENV.r - G.ENV.l); // world units per render px
  const cx = (G.ENV.l + G.ENV.r) / 2;
  const cy = (G.ENV.t + G.ENV.b) / 2;
  const toW = (x: number, y: number): Pt => [(x - cx) * k, -(y - cy) * k];
  const W = ENV_W;
  const H = (G.ENV.b - G.ENV.t) * k;
  const sealR = G.SEAL.r * k;
  const sealY = toW(0, G.SEAL.cy)[1];
  const vY = toW(0, G.POCKET_APEX[1])[1]; // the V of the open mouth
  const flapDepth = H / 2 - (sealY - 0.5 * sealR); // flap tip under the seal
  const bottomApexY = sealY + 0.25 * sealR; // bottom flap's creases meet under the seal
  // the card fits inside the envelope (portrait card, landscape envelope)
  const cardH = H * 0.93;
  const cardW = cardH * ((G.CARD.r - G.CARD.l) / (G.CARD.b - G.CARD.t));
  return {
    k,
    toW,
    /** the seal's centre across (0: the envelope's middle) */
    sealX: 0,
    W,
    H,
    sealR,
    sealY,
    vY,
    flapDepth,
    bottomApexY,
    cardH,
    cardW,
    lace: 0.108 * W,
  };
}

export type EnvelopeDims = ReturnType<typeof envelopeDims>;

/** top of the front pocket at x (the V edges of the mouth) */
export const pocketTop = (d: EnvelopeDims, x: number) =>
  d.vY + (Math.min(Math.abs(x), d.W / 2) / (d.W / 2)) * (d.H / 2 - d.vY);

type Cam = { x: number; y: number; D: number };

/** how much of the frame's height a tall piece needs to show whole */
export const TALL_FIT = 0.95;

/**
 * Camera framing for a canvas of w×h css px. The canvas is the Figma stage
 * (full screen on phones and tablets, the 16:9 stage on desktop), and the
 * render is object-cover'd onto it.
 */
export function framing(
  { width: w, height: h }: { width: number; height: number },
  G: OpeningGeometry,
  d: EnvelopeDims,
  idleShiftPct = 0,
  /** a full-screen tall piece (Velvet, the gates): never cut, even on a screen wider than the frame */
  tall = false,
) {
  const c = Math.max(w / G.IMG.w, h / G.IMG.h); // css px per render px
  // the tall pieces need the frame's whole height: where the screen shows
  // less of it (tablets), the camera draws back until it fits (the poster
  // does the same: .e3d-poster[data-tall])
  const fit = tall ? Math.min(1, h / c / (G.IMG.h * TALL_FIT)) : 1;
  const upp = d.k / c / fit; // world units per css px at z = 0
  const D = (h * upp) / (2 * TAN);
  const [x, y] = d.toW(G.IMG.w / 2, G.IMG.h / 2); // the canvas centre
  const idleY = (idleShiftPct / 100) * h * upp;

  // render px → world point on a plane z, seen by a camera {x, y, D}
  const unproject = (cam: Cam, px: number, py: number, z = 0): Pt => {
    const per = ((cam.D - z) * 2 * TAN) / h; // world per css px at z
    return [cam.x + (px - G.IMG.w / 2) * c * per, cam.y - (py - G.IMG.h / 2) * c * per];
  };

  // the end camera (Figma END): zoom about its origin
  const s = (G.END.sx + G.END.sy) / 2;
  const [fx, fy] = d.toW(G.END.ox, G.END.oy);
  const end = { s, fx, fy, x: fx + (x - fx) / s, y: fy + (y - fy) / s, D: D / s };

  // the card at rest: Figma "Card reveal" card, as seen by the end camera
  const cardPx = (G.CARD.b - G.CARD.t) * c;
  const cardZ = end.D - (d.cardH * h) / (cardPx * 2 * TAN);
  const [cardX, cardY] = unproject(
    end,
    (G.CARD.l + G.CARD.r) / 2,
    (G.CARD.t + G.CARD.b) / 2,
    cardZ,
  );

  // the broken seal at rest on the satin (Figma "Card reveal")
  const [sealX, sealY] = unproject(end, G.SEAL_TARGET.cx, G.SEAL_TARGET.cy, Z.satin);

  // how much of the satin the camera can ever see (at its widest)
  const view = { w: w * upp * 1.35, h: h * upp * 1.35, x, y: y + Math.min(0, idleY) };

  return {
    c,
    fit,
    upp,
    D,
    x,
    y,
    idleY,
    end,
    card: { x: cardX, y: cardY, z: cardZ },
    sealRest: { x: sealX, y: sealY },
    view,
    toW: d.toW,
  };
}

export type Framing = ReturnType<typeof framing>;

/**
 * Velvet's side flap covers about nine tenths of the envelope: its edge runs
 * from WRAP_FLAP_EDGE of the width at the top and the bottom in to a notch
 * at the seal (WRAP_SEAL_X), where the vellum shows the card beneath.
 */
export const WRAP_FLAP_EDGE = 0.97;
export const WRAP_SEAL_X = 0.82;

/**
 * The tall full-screen envelopes (Velvet's wrap, the gates of Modern Royalty
 * and Terracotta), in the Figma frame's render px: nearly the screen's whole
 * height, a little satin around it. Shared by the 3D scene and the
 * pre-rendered poster, so they line up (the scene tilts it in perspective
 * about its centre).
 */
export function portraitPiece(G: OpeningGeometry, kind: "wrap" | "gate" = "wrap") {
  const { w, h } = G.IMG;
  const portrait = h > w;
  // it fills the screen: nearly its full height, and on phones as wide as the
  // narrowest of them still shows whole (a 9:19.5 screen sees ~82% of the
  // render's width), so it is a little slimmer than 9:16 there
  const H = h * 0.86;
  const W = portrait ? Math.min(H * (9 / 16), w * 0.74) : H * (9 / 16);
  const l = w / 2 - W / 2;
  const t = h * 0.47 - H / 2;
  // the wrap's seal is where its side flap (nine tenths of the width) meets
  // the vellum; the gate's straddles the seam between its doors
  const seal =
    kind === "gate"
      ? { cx: l + W / 2, cy: t + H / 2, r: W * 0.125 }
      : { cx: l + W * WRAP_SEAL_X, cy: t + H / 2, r: W * 0.11 };
  return { l, t, r: l + W, b: t + H, w: W, h: H, seal };
}

export type PortraitPiece = ReturnType<typeof portraitPiece>;
