"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useInvitation } from "../context";
import { inView, riseChild, reducedChild } from "../lib/motion";
import { Photo } from "../components/Photo";
import { WaxSeal } from "../components/WaxSeal";
import { Flourish } from "../components/Flourish";

/**
 * Scene 02 — The invitation card · Emerald edition.
 * A green and gold card with an oval portrait, the families, the request,
 * the couple's names and a direct RSVP action.
 */
export function Scene02Card({ onNext, onRsvp }: { onNext: () => void; onRsvp: () => void }) {
  const { view } = useInvitation();
  const reduced = useReducedMotion();
  const child = reduced ? reducedChild : riseChild;
  const { families, requestLine, photos, heroPhoto } = view.content;
  const hero = heroPhoto ? photos[heroPhoto] : undefined;

  return (
    <section className="scene scene-card" aria-label="The invitation">
      <motion.div
        className="scene-card__stage"
        variants={{ animate: { transition: { staggerChildren: 0.1, delayChildren: 0.05 } } }}
        initial="initial"
        whileInView="animate"
        viewport={inView}
      >
        <motion.article
          className="invite-card"
          variants={child}
          whileHover={reduced ? undefined : { y: -4 }}
        >
          <Flourish corner="tr" />
          <Flourish corner="bl" />
          <div className="invite-card__portrait">
            <Photo photo={hero} width={320} height={420} preload />
            <span className="invite-card__seal" aria-hidden="true">
              <WaxSeal size={72} alt="" />
            </span>
          </div>

          <div className="invite-card__content">
            {(families.bride || families.groom) && (
              <p className="invite-card__families">
                {families.bride && <span>{families.bride}</span>}
                {families.bride && families.groom && (
                  <span className="invite-card__family-amp">&amp;</span>
                )}
                {families.groom && <span>{families.groom}</span>}
              </p>
            )}

            <p className="invite-card__request">{requestLine}</p>

            <span className="invite-card__rule" aria-hidden="true" />

            <h1 className="invite-card__names">
              <span className="invite-card__name">{view.couple.first}</span>
              <span className="invite-card__amp">&amp;</span>
              <span className="invite-card__name">{view.couple.second}</span>
            </h1>

            <p className="invite-card__date">{view.dates.footer}</p>

            <div className="invite-card__actions">
              <button type="button" className="vbtn vbtn--foil invite-card__cta" onClick={onNext}>
                See the details
              </button>
              <button type="button" className="vbtn vbtn--white invite-card__cta" onClick={onRsvp}>
                {view.rsvp.by ? `RSVP by ${view.rsvp.by}` : "RSVP"}
              </button>
            </div>
          </div>
        </motion.article>
      </motion.div>
    </section>
  );
}
