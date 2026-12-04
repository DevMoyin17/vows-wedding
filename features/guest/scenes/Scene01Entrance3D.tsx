"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import dynamic from "next/dynamic";
import { useReducedMotion } from "framer-motion";
import gsap from "gsap";
import { useInvitation } from "../context";
import { sound } from "../lib/sound";
import { fontFamily } from "../lib/fonts";
import { useEntranceLayout, useHydrated, type EntranceLayout } from "../lib/useEntranceLayout";
import { MusicChip } from "../components/MusicChip";
import { TapHint } from "../components/TapHint";
import { PORTRAIT, WIDE, type OpeningGeometry } from "../lib/openingGeometry";
import { readableAccent } from "@/lib/invitation/theme";
import { resolveTheme, withCoupleColours, type ResolvedTheme } from "../three/envelope/themes";
import { portraitPiece, Z } from "../three/envelope/framing";
import POSTER_SEALS_JSON from "../three/envelope/poster-seals.json";
import { StackedNames } from "../components/StackedNames";

const POSTER_SEALS: Record<string, { x: number; y: number; r: number }> = POSTER_SEALS_JSON;
import type {
  EnvelopeCanvasProps,
  EnvelopeParts,
  EnvelopeWords,
} from "../three/envelope/EnvelopeCanvas";

declare global {
  interface Window {
    /** Dev only: lets QA scrub the opening timeline from the console. */
    __openingTimeline?: gsap.core.Timeline;
  }
}

// three.js loads on its own, after the page's text is already on screen,
// and never on the server
const EnvelopeCanvas = dynamic<EnvelopeCanvasProps>(
  () => import("../three/envelope/EnvelopeCanvas"),
  { ssr: false, loading: () => null },
);

/* tablet's Figma Default sits the envelope 79.5 px higher than its keyframes;
   on phones it waits a little lower, nearer the middle of the screen */
const IDLE_SHIFT: Record<EntranceLayout, number> = {
  mobile: 2.5,
  tablet: (-79.5 / 1024) * 100,
  desktop: 0,
};
/* the tall envelopes fill the screen: on phones they come down to its middle */
const TALL_SHIFT: Record<EntranceLayout, number> = {
  mobile: 1.8,
  tablet: 0,
  desktop: 0,
};

type Phase = "idle" | "playing" | "hold" | "leaving" | "open";

/** ?e3d-bake: draws the idle scene alone, seal blank, for scripts/bake-envelopes.mjs */
const isBake = () =>
  typeof window !== "undefined" && new URLSearchParams(window.location.search).has("e3d-bake");

/**
 * The first frame of this design's 3D envelope, pre-rendered from the real
 * scene (scripts/bake-envelopes.mjs) with a blank seal; the couple's initials
 * are pressed into it here. It is in the server's HTML, so the envelope is
 * there the moment the page appears, and it is mapped onto the screen exactly
 * as the 3D render is (object-cover of the Figma frame), so when the live
 * scene is ready it takes over on an identical frame.
 */
function EnvelopePoster({
  G,
  layout,
  theme,
  initials,
  shift,
}: {
  G: OpeningGeometry;
  layout: "portrait" | "wide";
  theme: ResolvedTheme;
  initials: string;
  shift: number;
}) {
  const { IMG } = G;
  // where the bake found the seal (tilted designs), else the Figma seal
  const baked = POSTER_SEALS[`${theme.key}-${layout}`];
  const SEAL = baked
    ? { cx: baked.x * IMG.w, cy: baked.y * IMG.h, r: baked.r * IMG.w }
    : theme.style.layout !== "envelope"
      ? portraitPiece(G, theme.style.layout).seal
      : G.SEAL;
  const pct = (v: number, total: number) => `${(v / total) * 100}%`;
  const monogram = theme.style.emblem === "monogram" && !theme.style.ribbon;
  return (
    <div
      className="e3d-poster"
      aria-hidden="true"
      data-tall={theme.style.layout !== "envelope" || undefined}
      style={
        {
          "--poster-ar": IMG.w / IMG.h,
          "--poster-shift": `${shift}%`,
        } as CSSProperties
      }
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- full-bleed, decoded before hydration */}
      <img
        src={`/assets/three/posters/v3/${theme.key}-${layout}.webp`}
        alt=""
        fetchPriority="high"
        decoding="async"
      />
      {monogram && initials && (
        <span
          className="e3d-poster__initials"
          style={
            {
              left: pct(SEAL.cx, IMG.w),
              top: pct(SEAL.cy, IMG.h),
              width: pct(2 * SEAL.r, IMG.w),
              "--wax": theme.seal.color,
            } as CSSProperties
          }
        >
          <span>{initials[0]}</span>
          <span>{initials[1] ?? ""}</span>
        </span>
      )}
    </div>
  );
}

/**
 * Scene 01: the invitation entrance, in real 3D.
 *
 * The envelope, lace, wax seal, card, pearls and petals are built in code
 * (features/guest/three/envelope) and coloured by the template theme, so the
 * same scene serves every template and a couple's own colours. There is no
 * image fallback: on the rare device without WebGL2 the same page shows the
 * names and the button, and the button opens the invitation directly.
 *
 * Tap "Open your invitation": the seal is pressed and cracks, lifts off and
 * comes to rest on the satin; the flap hinges open; the card slides out of
 * the pocket, rises towards you and settles over the envelope; then the
 * first page.
 */
export function Scene01Entrance3D({
  onOpened,
  webgl = true,
}: {
  onOpened: () => void;
  /** False when the device has no WebGL2: no envelope, the button opens directly. */
  webgl?: boolean;
}) {
  const { view } = useInvitation();
  const [phase, setPhase] = useState<Phase>("idle");
  const [ready, setReady] = useState(!webgl);
  const rootRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const holdRef = useRef(false);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const partsRef = useRef<EnvelopeParts | null>(null);
  const reduced = useReducedMotion();
  const bp = useEntranceLayout();
  const hydrated = useHydrated();
  const G = bp === "desktop" ? WIDE : PORTRAIT;
  const layoutKey = bp === "desktop" ? "wide" : "portrait";
  const envelopeTheme = view.template.envelopeTheme;
  // the couple's colour code recolours the envelope: first colour the paper, second the metal
  const coupleAccent = view.content.theme?.accent;
  const coupleMetal = view.content.theme?.metal;
  const ownColours = !!(coupleAccent || coupleMetal);
  const theme = useMemo(() => {
    const base = resolveTheme(envelopeTheme);
    if (!coupleAccent && !coupleMetal) return base;
    return withCoupleColours(base, {
      accent: coupleAccent,
      metal: coupleMetal,
      inkAccent: coupleAccent ? readableAccent(coupleAccent) : undefined,
    });
  }, [envelopeTheme, coupleAccent, coupleMetal]);
  const { first, second, initials } = view.couple;
  const dateShort = view.dates.short;
  const [bake] = useState(isBake);
  // the poster is baked unshifted: the page moves it as it moves the scene
  const idleShift = bake ? 0 : theme.style.layout === "envelope" ? IDLE_SHIFT[bp] : TALL_SHIFT[bp];
  const words = useMemo<EnvelopeWords>(
    () => ({
      initials: bake ? "" : initials,
      over: "Together with their families",
      names: [first, `& ${second}`],
      request: "request the pleasure of your company",
      date: dateShort,
    }),
    [bake, initials, first, second, dateShort],
  );

  // fetch the 3D code straight away, alongside the fonts (it used to start
  // only once the fonts were ready)
  useEffect(() => {
    if (webgl) void import("../three/envelope/EnvelopeCanvas");
  }, [webgl]);

  // the card is printed with the site's fonts: wait for them
  const [fontsReady, setFontsReady] = useState(false);
  useEffect(() => {
    const display = fontFamily("display");
    const body = fontFamily("body");
    const loads = [
      `600 80px ${display}`,
      `400 80px ${display}`,
      `italic 400 80px ${display}`,
      `500 40px ${body}`,
    ].map((f) => document.fonts?.load(f).catch(() => {}));
    let alive = true;
    void Promise.all(loads).then(() => {
      if (alive) setFontsReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => () => void tlRef.current?.kill(), []);
  const onReady = useCallback(() => setReady(true), []);
  // draw continuously while the scene settles in (fonts, textures, size), then
  // only on demand until the tap, to spare the battery
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!ready) return;
    const t = window.setTimeout(() => setSettled(true), 1500);
    return () => window.clearTimeout(t);
  }, [ready]);

  const open = () => {
    if (phase !== "idle") return;
    if (!webgl) {
      setPhase("open");
      void sound.startOnGesture();
      onOpened();
      return;
    }
    const P = partsRef.current;
    if (!P) return;
    setPhase("playing");
    document.body.style.cursor = "";
    void sound.startOnGesture();

    const { rig, f, d, flap, seal, flakes, card, gloss, ribbon, vellum } = P;
    rig.started = true;
    const root = rootRef.current;
    const finish = () => {
      setPhase("open");
      onOpened();
    };

    // the hold is marked on the element, not in React state: a re-render
    // here would cost a frame just as the card settles
    const hold = () => {
      holdRef.current = true;
      const el = sectionRef.current;
      if (el) el.dataset.phase = "hold";
    };
    const crack = () => {
      seal.whole.scale.setScalar(0.0001);
      seal.main.scale.setScalar(1);
      seal.chip.children[0]?.scale.setScalar(1);
    };
    const restZ = Z.satin; // the puddle comes to rest on the satin

    if (reduced) {
      const tl = gsap.timeline({ onComplete: finish });
      tl.call(() => {
        crack();
        if (P.kind === "wrap") {
          flap.rotation.y = -Math.PI * 0.97;
          if (vellum) vellum.visible = false;
          return;
        }
        if (P.kind === "gate") {
          flap.rotation.y = -GATE_OPEN;
          if (P.flap2) P.flap2.rotation.y = GATE_OPEN;
          return;
        }
        if (ribbon) ribbon.visible = false;
        if (vellum) vellum.visible = false;
        flap.rotation.x = -Math.PI;
        seal.group.position.set(f.sealRest.x, f.sealRest.y, Z.satin);
        card.position.set(f.card.x, f.card.y, f.card.z);
        Object.assign(rig, { s: f.end.s, fx: f.end.fx, fy: f.end.fy, oy: 0 });
      })
        .to({}, { duration: 1.8 })
        .to(root ?? [], { autoAlpha: 0, duration: 0.3 });
      tlRef.current = tl;
      return;
    }

    if (P.kind !== "envelope") {
      tlRef.current = portraitTimeline(P, {
        finish,
        crack,
        root,
        bp,
        onHold: hold,
        setLeaving: () => setPhase("leaving"),
      });
      if (process.env.NODE_ENV !== "production") window.__openingTimeline = tlRef.current;
      return;
    }

    const tl = gsap.timeline({ onComplete: finish });
    tlRef.current = tl;
    if (process.env.NODE_ENV !== "production") window.__openingTimeline = tl;

    const R = d.sealR;
    // the ribbon is released as the bow comes off; the vellum lifts away
    if (ribbon) {
      tl.to(ribbon.scale, { y: 0.0001, duration: 0.42, ease: "power2.in" }, 0.62).set(
        ribbon,
        { visible: false },
        1.06,
      );
    }
    if (vellum) {
      tl.to(vellum.material, { opacity: 0, duration: 0.75, ease: "power1.in" }, 0.45)
        .to(vellum.position, { x: "-=0.35", z: "+=0.25", duration: 0.85, ease: "power1.in" }, 0.45)
        .set(vellum, { visible: false }, 1.3);
    }
    tl
      /* 1 · the camera leans in; the seal is pressed and cracks ------------ */
      .to(rig, { oy: 0, duration: 1.1, ease: "sine.inOut" }, 0)
      .set(rig, { fx: 0, fy: d.sealY }, 0)
      .to(rig, { s: bp === "desktop" ? 1.07 : 1.12, duration: 1.15, ease: "sine.inOut" }, 0.05)
      .to(
        seal.group.scale,
        { x: 0.975, y: 0.975, z: 0.78, duration: 0.28, ease: "power2.out" },
        0.1,
      )
      .call(crack, undefined, 0.66)
      .call(() => navigator.vibrate?.(10), undefined, 0.68)
      .to(seal.group.scale, { x: 1, y: 1, z: 1, duration: 0.3, ease: "back.out(2)" }, 0.68)
      .to(
        seal.chip.position,
        { x: 0.05 * R, y: 0.03 * R, z: 0.03, duration: 0.5, ease: "power2.out" },
        0.7,
      )
      .to(seal.chip.rotation, { y: 0.35, z: -0.12, duration: 0.5, ease: "power2.out" }, 0.7)
      .fromTo(flakes, { t: 0 }, { t: 1, duration: 1.3, ease: "power1.out" }, 0.68)

      /* 2 · the camera eases back; the seal lifts off onto the satin ------- */
      .to(rig, { s: 1, duration: 1.0, ease: "sine.inOut" }, 1.2)
      .to(
        seal.group.position,
        { x: f.sealRest.x, y: f.sealRest.y, duration: 1.15, ease: "power2.inOut" },
        1.22,
      )
      .to(
        seal.group.position,
        {
          keyframes: { z: [seal.group.position.z, 0.55, restZ] },
          duration: 1.15,
          ease: "sine.inOut",
        },
        1.22,
      )
      .to(
        seal.group.rotation,
        {
          keyframes: { x: [0, 0.35, 0], y: [0, -0.25, 0] },
          z: 0.35,
          duration: 1.15,
          ease: "sine.inOut",
        },
        1.22,
      )
      .to(
        seal.chip.position,
        { x: 0.5 * R, y: -0.16 * R, z: 0, duration: 1.15, ease: "power2.inOut" },
        1.22,
      )
      .to(seal.chip.rotation, { y: 0, z: -0.45, duration: 1.15, ease: "power2.inOut" }, 1.22)

      /* 3 · the flap hinges open ------------------------------------------ */
      // (the paper's bend follows the angle: EnvelopeCanvas)
      .to(flap.rotation, { x: -Math.PI, duration: 1.6, ease: "power1.inOut" }, 1.35)

      /* 4 · the card slides up out of the pocket -------------------------- */
      .to(card.position, { y: P.cardYOut, duration: 1.45, ease: "sine.inOut" }, 2.6)
      .to(card.rotation, { z: -0.022, duration: 1.45, ease: "sine.inOut" }, 2.6)

      /* 5 · it lifts towards you and settles over the envelope ------------- */
      .set(rig, { fx: f.end.fx, fy: f.end.fy }, 4.05)
      .to(rig, { s: f.end.s, duration: 1.3, ease: "power2.inOut" }, 4.05)
      .to(card.position, { x: f.card.x, y: f.card.y, duration: 1.35, ease: "power2.inOut" }, 4.05)
      .to(card.position, { z: f.card.z, duration: 1.35, ease: "power2.inOut" }, 4.05)
      .to(
        card.rotation,
        {
          keyframes: { x: [0, -0.22, 0], y: [0, 0.08, 0] },
          z: 0,
          duration: 1.35,
          ease: "sine.inOut",
        },
        4.05,
      )

      /* 6 · a glint across the card, a moment to read, then the first page */
      .fromTo(gloss.uP, { value: -0.6 }, { value: 1.9, duration: 1.4, ease: "power1.inOut" }, 5.5)
      // the hold is marked on the element, not in React state: a re-render
      // here would cost a frame just as the card settles
      .call(hold, undefined, 5.5)
      // the card has settled on the envelope at 5.4 s: two seconds to read it
      .add("out", 7.4)
      .call(() => setPhase("leaving"), undefined, "out")
      .to(root ?? [], { autoAlpha: 0, duration: 0.6, ease: "power1.in" }, "out");
  };

  // tapping the wax seal opens the envelope too (always the latest `open`)
  const openRef = useRef(open);
  useLayoutEffect(() => {
    openRef.current = open;
  });
  const onSealTap = useCallback(() => openRef.current(), []);

  const skipHold = () => {
    if (holdRef.current && phase === "playing") tlRef.current?.seek("out");
  };

  return (
    <section
      ref={sectionRef}
      className="scene scene-entrance scene-entrance--3d"
      aria-label="Invitation entrance"
      data-phase={phase}
      data-bp={bp}
      data-ssr={hydrated ? undefined : ""}
      data-bake={bake || undefined}
      data-layout={theme.style.layout}
      data-ready={ready || undefined}
      onClick={skipHold}
      style={{ "--e3d-satin": theme.satin[1] } as CSSProperties}
    >
      <div ref={rootRef} className="env-stage">
        {/* tapping the envelope opens it too (the button below is the
            keyboard and screen-reader way) */}
        <div
          className="e3d-stage"
          aria-hidden="true"
          data-tappable={(ready && phase === "idle") || undefined}
          onClick={() => {
            if (ready && phase === "idle") open();
          }}
        >
          {/* the still poster is baked in the design's own colours: skipped for the couple's */}
          {webgl && !bake && !ownColours && (
            <EnvelopePoster
              G={G}
              layout={layoutKey}
              theme={theme}
              initials={initials}
              shift={idleShift}
            />
          )}
          {webgl && fontsReady && (
            <EnvelopeCanvas
              key={layoutKey}
              G={G}
              layoutKey={layoutKey}
              theme={theme}
              words={words}
              idleShift={idleShift}
              partsRef={partsRef}
              onReady={onReady}
              onSealTap={onSealTap}
              playing={
                !settled ||
                phase === "playing" ||
                phase === "hold" ||
                // the tall envelopes sway while they wait
                (theme.style.layout !== "envelope" && !bake)
              }
              still={bake}
            />
          )}
        </div>

        <div className="scene-entrance__light scene-entrance__light--top" aria-hidden="true" />
        <div className="scene-entrance__light scene-entrance__light--bottom" aria-hidden="true" />

        <MusicChip className="scene-entrance__chip" expandedLabel="Now playing · Our song" />

        <div className="scene-entrance__head">
          <p className="type-overline">You are invited to the wedding of</p>
          <h1 className="scene-entrance__names">
            <StackedNames first={first} second={second} ampClassName="scene-entrance__amp" />
          </h1>
        </div>

        <div className="scene-entrance__cta">
          <p className="scene-entrance__prompt">{view.messages.welcome}</p>
          {phase === "idle" && <TapHint onOpen={open} disabled={!ready} />}
        </div>
      </div>
    </section>
  );
}

type PortraitHooks = {
  finish: () => void;
  crack: () => void;
  root: HTMLDivElement | null;
  bp: EntranceLayout;
  onHold: () => void;
  setLeaving: () => void;
};

/** how far a gate's doors swing open (radians) */
const GATE_OPEN = Math.PI * 0.92;

/**
 * The tall envelopes' openings. The seal is pressed and cracks, then
 *  - wrap (Velvet): the flap swings up and over to the left, carrying it;
 *    the vellum lifts away;
 *  - gate (Modern Royalty, Terracotta): the doors swing open to the left
 *    and the right, the broken seal on the left one;
 * and the card rises out of the envelope towards you.
 */
function portraitTimeline(P: EnvelopeParts, h: PortraitHooks): gsap.core.Timeline {
  const { rig, flap, flap2, seal, flakes, card, gloss, vellum, piece } = P;
  const tl = gsap.timeline({ onComplete: h.finish });
  const R = piece.seal.r;
  tl.to(rig, { oy: 0, duration: 1, ease: "sine.inOut" }, 0);
  {
    tl.set(rig, { fx: piece.seal.x, fy: piece.seal.y }, 0)
      .to(rig, { s: h.bp === "desktop" ? 1.06 : 1.1, duration: 1.1, ease: "sine.inOut" }, 0.05)
      .to(
        seal.group.scale,
        { x: 0.975, y: 0.975, z: 0.78, duration: 0.28, ease: "power2.out" },
        0.1,
      )
      .call(h.crack, undefined, 0.66)
      .call(() => navigator.vibrate?.(10), undefined, 0.68)
      .to(seal.group.scale, { x: 1, y: 1, z: 1, duration: 0.3, ease: "back.out(2)" }, 0.68)
      .to(
        seal.chip.position,
        { x: 0.05 * R, y: 0.03 * R, z: 0.03, duration: 0.5, ease: "power2.out" },
        0.7,
      )
      .to(seal.chip.rotation, { y: 0.35, z: -0.12, duration: 0.5, ease: "power2.out" }, 0.7)
      .fromTo(flakes, { t: 0 }, { t: 1, duration: 1.3, ease: "power1.out" }, 0.68)
      .to(rig, { s: 1, duration: 1.0, ease: "sine.inOut" }, 1.2);
    if (P.kind === "gate") {
      // the doors part: the left (with the seal) a beat before the right
      tl.to(flap.rotation, { y: -GATE_OPEN, duration: 1.8, ease: "power2.inOut" }, 1.25);
      if (flap2) {
        tl.to(flap2.rotation, { y: GATE_OPEN, duration: 1.8, ease: "power2.inOut" }, 1.4);
      }
    } else {
      // the flap swings up and over to the left, the broken seal with it
      tl.to(flap.rotation, { y: -Math.PI * 0.97, duration: 1.7, ease: "power2.inOut" }, 1.3);
    }
    if (vellum) {
      tl.to(vellum.material, { opacity: 0, duration: 0.9, ease: "power1.in" }, 1.9)
        .to(vellum.position, { x: "+=0.35", z: "+=0.3", duration: 1.0, ease: "power1.in" }, 1.9)
        .set(vellum, { visible: false }, 2.9);
    }
  }
  const t = 2.7;

  // the card rises out of the envelope; the camera eases in on it
  tl.set(rig, { fx: piece.card.x, fy: piece.card.y }, t)
    .to(rig, { s: 1.12, duration: 1.5, ease: "sine.inOut" }, t)
    .to(card.position, { z: "+=0.5", duration: 1.5, ease: "power2.inOut" }, t)
    .to(
      card.rotation,
      { keyframes: { x: [0, 0.1, 0.2], y: [0, -0.06, -0.11] }, duration: 1.5, ease: "sine.inOut" },
      t,
    )
    .fromTo(gloss.uP, { value: -0.6 }, { value: 1.9, duration: 1.4, ease: "power1.inOut" }, t + 1.2)
    .call(h.onHold, undefined, t + 1.3)
    .add("out", t + 3.2)
    .call(h.setLeaving, undefined, "out")
    .to(h.root ?? [], { autoAlpha: 0, duration: 0.6, ease: "power1.in" }, "out");
  return tl;
}
