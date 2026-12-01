"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useInvitation } from "../context";
import { sound } from "../lib/sound";
import { MusicChip } from "../components/MusicChip";
import { WaxSeal } from "../components/WaxSeal";

type Phase = "idle" | "opening" | "leaving";

/**
 * Scene 01: the gatefold opening (Essential and Signature; also Luxe on a
 * device without WebGL2). A folded card closed with a band and a wax seal in
 * the couple's initials. Tap the card or the button: the seal lifts away, the
 * two panels swing open, and the invitation follows. Pure CSS + Framer Motion,
 * so it is ready the moment the page is.
 */
export function Scene01EntranceCard({ onOpened }: { onOpened: () => void }) {
  const { view } = useInvitation();
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("idle");
  const timers = useRef<number[]>([]);
  const hasMusic = view.features.music && !!view.content.music;

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const open = () => {
    if (phase !== "idle") return;
    void sound.startOnGesture();
    setPhase("opening");
    const openFor = reduced ? 300 : 1900;
    timers.current.push(
      window.setTimeout(() => setPhase("leaving"), openFor),
      window.setTimeout(onOpened, openFor + (reduced ? 200 : 650)),
    );
  };

  const opening = phase !== "idle";
  const door = (side: 1 | -1) => ({
    rotateY: opening ? (reduced ? 0 : side * -112) : 0,
    opacity: opening && reduced ? 0 : 1,
  });
  const doorTransition = {
    duration: reduced ? 0.25 : 1.25,
    ease: [0.65, 0, 0.35, 1],
    delay: reduced ? 0 : 0.45,
  } as const;

  return (
    <motion.section
      className="scene scene-gatefold"
      aria-label="Invitation entrance"
      data-phase={phase}
      animate={{ opacity: phase === "leaving" ? 0 : 1 }}
      transition={{ duration: reduced ? 0.2 : 0.6, ease: "easeIn" }}
    >
      <MusicChip className="gatefold__chip" expandedLabel="Now playing · Our song" />

      <header className="gatefold__head">
        <p className="type-overline">You are invited to the wedding of</p>
        <h1 className="gatefold__names">
          {view.couple.first}
          <span className="gatefold__amp">&amp;</span>
          {view.couple.second}
        </h1>
      </header>

      <div className="gatefold__stage">
        <motion.button
          type="button"
          className="gatefold"
          onClick={open}
          aria-label="Open your invitation"
          disabled={opening}
          whileTap={reduced || opening ? undefined : { scale: 0.985 }}
          animate={opening && !reduced ? { y: -6, scale: 1.03 } : { y: 0, scale: 1 }}
          transition={{ duration: 1.6, ease: [0.22, 0.61, 0.36, 1] }}
        >
          {/* the inner card, revealed as the panels open */}
          <span className="gatefold__inside" aria-hidden="true">
            <span className="gatefold__inside-over">Together with their families</span>
            <span className="gatefold__inside-names">
              {view.couple.first}
              <em>&amp;</em>
              {view.couple.second}
            </span>
            <span className="gatefold__inside-date">{view.dates.short}</span>
          </span>

          <motion.span
            className="gatefold__door gatefold__door--left"
            aria-hidden="true"
            style={{ transformOrigin: "left center" }}
            animate={door(1)}
            transition={doorTransition}
          />
          <motion.span
            className="gatefold__door gatefold__door--right"
            aria-hidden="true"
            style={{ transformOrigin: "right center" }}
            animate={door(-1)}
            transition={doorTransition}
          />

          <motion.span
            className="gatefold__band"
            aria-hidden="true"
            animate={{ opacity: opening ? 0 : 1, scaleX: opening && !reduced ? 1.06 : 1 }}
            transition={{ duration: 0.35, delay: reduced ? 0 : 0.25 }}
          />
          <motion.span
            className="gatefold__seal"
            aria-hidden="true"
            animate={
              opening
                ? { scale: reduced ? 1 : [1, 0.92, 1.18], opacity: 0, y: reduced ? 0 : -18 }
                : { scale: 1, opacity: 1, y: 0 }
            }
            transition={{ duration: reduced ? 0.2 : 0.55, ease: "easeOut" }}
          >
            <WaxSeal size={86} />
          </motion.span>
        </motion.button>
      </div>

      <div className="gatefold__cta">
        <p className="gatefold__prompt">{view.messages.welcome}</p>
        <button
          type="button"
          className="vbtn vbtn--foil gatefold__open"
          onClick={open}
          disabled={opening}
        >
          Open your invitation
        </button>
        {hasMusic && <p className="gatefold__music">Opens with music. Turn your sound up.</p>}
      </div>
    </motion.section>
  );
}
