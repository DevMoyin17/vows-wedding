"use client";

import { motion, useReducedMotion, type Variants } from "framer-motion";
import { useInvitation } from "../context";
import { inView } from "../lib/motion";
import { Flourish } from "../components/Flourish";

const riseChild: Variants = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 0.61, 0.36, 1] } },
};
const reducedChild: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.2 } },
};

/**
 * Scene 09 — With gratitude · Emerald edition.
 * A deep green closing with gold script, the couple's names and the date.
 */
export function Scene09Closing({
  onDetails,
  onReplay,
}: {
  onDetails: () => void;
  onReplay: () => void;
}) {
  const { view } = useInvitation();
  const reduced = useReducedMotion();
  const child = reduced ? reducedChild : riseChild;

  return (
    <section className="scene scene-thanks" aria-label="With gratitude">
      <motion.div
        className="thanks-card"
        initial="initial"
        whileInView="animate"
        viewport={inView}
        whileHover={reduced ? undefined : { y: -4 }}
        variants={{ animate: { transition: { staggerChildren: 0.09, delayChildren: 0.15 } } }}
      >
        <Flourish corner="tl" />
        <Flourish corner="br" />
        <motion.p className="thanks-card__script" variants={child}>
          With gratitude
        </motion.p>
        <motion.p className="thanks-card__line" variants={child}>
          Thank you for celebrating with us.
          <br />
          Your presence is the finest gift.
        </motion.p>
        <motion.span className="thanks-card__rule" variants={child} aria-hidden="true" />
        <motion.h1 className="thanks-card__names" variants={child}>
          {view.couple.first} <span className="thanks-card__amp">&amp;</span> {view.couple.second}
        </motion.h1>
        <motion.p className="thanks-card__date" variants={child}>
          {view.dates.short}
        </motion.p>
      </motion.div>

      <motion.div
        className="thanks-actions"
        initial="initial"
        whileInView="animate"
        viewport={inView}
        variants={riseChild}
      >
        <button type="button" className="vbtn vbtn--foil" onClick={onDetails}>
          View the details
        </button>
        <button type="button" className="vbtn vbtn--ghost" onClick={onReplay}>
          Replay
        </button>
      </motion.div>

      <p className="thanks-footer">Made with VOWS</p>
    </section>
  );
}
