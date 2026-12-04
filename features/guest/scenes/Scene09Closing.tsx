"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useInvitation } from "../context";
import { inView, riseChild, reducedChild } from "../lib/motion";
import { Flourish } from "../components/Flourish";
import { OurSong } from "../components/OurSong";
import { Photo } from "../components/Photo";
import { WaxSeal } from "../components/WaxSeal";
import { StackedNames } from "../components/StackedNames";

/**
 * Scene 09 — the closing. Each template composes it after its Figma
 * "09 — Closing" frame:
 *
 *   royalty     "With love," over a full-bleed portrait, gold seal
 *   garden      an arched portrait, seal and script
 *   lace        a thank-you card with a seal
 *   coast       seal and "See you in <city>"
 *   midnight    the back cover: "Fin." and a colophon
 *   terracotta  the coloured thank-you card (original; also Velvet)
 *
 * Essential opens straight onto the invitation, so its closing has no seal
 * and nothing to replay.
 */
type Actions = { onDetails: () => void; onReplay: () => void };

function useClosing() {
  const { view } = useInvitation();
  const reduced = useReducedMotion();
  const { photos, heroPhoto, saveTheDatePhoto, city, country } = view.content;
  const key = heroPhoto ?? saveTheDatePhoto;
  return {
    view,
    city,
    essential: view.package === "essential",
    place: country ? `${city}, ${country}` : city,
    photo: key ? photos[key] : undefined,
    child: reduced ? reducedChild : riseChild,
  };
}

function Stage({ className, children }: { className: string; children: ReactNode }) {
  return (
    <motion.div
      className={className}
      variants={{ animate: { transition: { staggerChildren: 0.09, delayChildren: 0.1 } } }}
      initial="initial"
      whileInView="animate"
      viewport={inView}
    >
      {children}
    </motion.div>
  );
}

function Names({ className }: { className: string }) {
  const { view } = useInvitation();
  return (
    <h1 className={className}>
      <StackedNames first={view.couple.first} second={view.couple.second} ampClassName="cl-amp" />
    </h1>
  );
}

function Buttons({
  onDetails,
  onReplay,
  details = "Wedding details",
  replay = "Replay",
}: Actions & {
  details?: string;
  replay?: string;
}) {
  const { essential } = useClosing();
  return (
    <>
      <OurSong />
      <div className="cl-actions">
        <button type="button" className="cl-btn cl-btn--main" onClick={onDetails}>
          {details}
        </button>
        {!essential && (
          <button type="button" className="cl-btn cl-btn--text" onClick={onReplay}>
            {replay}
          </button>
        )}
      </div>
    </>
  );
}

/* ------------------------------------------------------------ royalty -- */

function Royalty(actions: Actions) {
  const { view, city, photo, child, essential } = useClosing();
  return (
    <section className="scene scene-thanks cl cl--royalty" aria-label="With love">
      <Photo photo={photo} alt="" width={1080} height={1600} sizes="100vw" className="cl-bg" />
      <span className="cl-veil" aria-hidden="true" />
      <Stage className="cl-inner">
        {!essential && (
          <motion.div variants={child}>
            <WaxSeal size={104} />
          </motion.div>
        )}
        <motion.p className="cl-script" variants={child}>
          With love,
        </motion.p>
        <motion.div variants={child}>
          <Names className="cl-names" />
        </motion.div>
        <motion.p className="cl-line" variants={child}>
          {view.messages.thankYou}
        </motion.p>
        <motion.p className="cl-date" variants={child}>
          {view.dates.short} · {city}
        </motion.p>
        <motion.div variants={child}>
          <Buttons {...actions} details="View wedding details" replay="Replay the invitation" />
        </motion.div>
      </Stage>
      <p className="thanks-footer cl-footer">Made with VOWS</p>
    </section>
  );
}

/* ------------------------------------------------------------- garden -- */

function Garden(actions: Actions) {
  const { view, city, photo, child, essential } = useClosing();
  return (
    <section className="scene scene-thanks cl cl--garden" aria-label="With love">
      <Stage className="cl-inner">
        <motion.div className="cl-arch" variants={child}>
          <Photo photo={photo} alt="" width={420} height={520} sizes="80vw" />
        </motion.div>
        {!essential && (
          <motion.div className="cl-seal" variants={child}>
            <WaxSeal size={78} />
          </motion.div>
        )}
        <motion.p className="cl-script" variants={child}>
          With love,
        </motion.p>
        <motion.div variants={child}>
          <Names className="cl-names" />
        </motion.div>
        <motion.p className="cl-date" variants={child}>
          {view.dates.short} · {city}
        </motion.p>
        <motion.div variants={child}>
          <Buttons {...actions} />
        </motion.div>
      </Stage>
      <p className="thanks-footer cl-footer">Made with VOWS</p>
    </section>
  );
}

/* --------------------------------------------------------------- lace -- */

function Lace(actions: Actions) {
  const { view, child, essential } = useClosing();
  return (
    <section className="scene scene-thanks cl cl--lace" aria-label="With gratitude">
      <Stage className="cl-inner">
        <motion.article className="cl-card" variants={child}>
          {!essential && <WaxSeal size={84} />}
          <p className="cl-script">With gratitude</p>
          <p className="cl-line">{view.messages.thankYou}</p>
          <span className="cl-dots" aria-hidden="true" />
          <Names className="cl-names" />
          <p className="cl-date">{view.dates.short}</p>
        </motion.article>
        <motion.div variants={child}>
          <Buttons {...actions} />
        </motion.div>
      </Stage>
      <p className="thanks-footer cl-footer">Made with VOWS</p>
    </section>
  );
}

/* -------------------------------------------------------------- coast -- */

function Coast(actions: Actions) {
  const { view, city, child, essential } = useClosing();
  return (
    <section className="scene scene-thanks cl cl--coast" aria-label="See you there">
      <Stage className="cl-inner">
        {!essential && (
          <motion.div className="cl-seal" variants={child}>
            <WaxSeal size={70} />
          </motion.div>
        )}
        <motion.h1 className="cl-script" variants={child}>
          See you in {city}
        </motion.h1>
        <motion.p className="cl-line" variants={child}>
          With love, {view.couple.first} &amp; {view.couple.second}
        </motion.p>
        <motion.p className="cl-date" variants={child}>
          {view.dates.short}
        </motion.p>
        <motion.div variants={child}>
          <Buttons {...actions} />
        </motion.div>
      </Stage>
      <p className="thanks-footer cl-footer">Made with VOWS</p>
    </section>
  );
}

/* ----------------------------------------------------------- midnight -- */

function Midnight(actions: Actions) {
  const { view, place, child } = useClosing();
  const music = view.content.music?.label;
  return (
    <section className="scene scene-thanks cl cl--midnight" aria-label="The back cover">
      <Stage className="cl-inner">
        <motion.p className="cl-fin" variants={child} aria-hidden="true">
          Fin.
        </motion.p>
        <motion.h1 className="cl-head" variants={child}>
          Thank you for reading and for celebrating with us.
        </motion.h1>
        <motion.dl className="cl-colophon" variants={child}>
          <div>
            <dt>Couple</dt>
            <dd>{view.couple.names}</dd>
          </div>
          <div>
            <dt>Date</dt>
            <dd>{view.dates.long}</dd>
          </div>
          <div>
            <dt>Place</dt>
            <dd>{place}</dd>
          </div>
          {music && (
            <div>
              <dt>Soundtrack</dt>
              <dd>{music}</dd>
            </div>
          )}
        </motion.dl>
        <motion.div variants={child}>
          <Buttons {...actions} replay="Read again" />
        </motion.div>
      </Stage>
      <p className="thanks-footer cl-footer">Made with VOWS</p>
    </section>
  );
}

/* ---------------------------------------- terracotta + velvet (original) -- */

function Classic({ onDetails, onReplay }: Actions) {
  const { view, child, essential } = useClosing();
  const reduced = useReducedMotion();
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
          {view.messages.thankYou}
        </motion.p>
        <motion.span className="thanks-card__rule" variants={child} aria-hidden="true" />
        <motion.h1 className="thanks-card__names" variants={child}>
          <StackedNames
            first={view.couple.first}
            second={view.couple.second}
            ampClassName="thanks-card__amp"
          />
        </motion.h1>
        <motion.p className="thanks-card__date" variants={child}>
          {view.dates.short}
        </motion.p>
      </motion.div>

      <OurSong />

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
        {!essential && (
          <button type="button" className="vbtn vbtn--ghost" onClick={onReplay}>
            Replay
          </button>
        )}
      </motion.div>

      <p className="thanks-footer">Made with VOWS</p>
    </section>
  );
}

const VARIANTS = {
  royalty: Royalty,
  garden: Garden,
  lace: Lace,
  coast: Coast,
  midnight: Midnight,
  velvet: Classic,
  terracotta: Classic,
} as const;

export function Scene09Closing(actions: Actions) {
  const { view } = useInvitation();
  const Variant = VARIANTS[view.template.slug] ?? Classic;
  return <Variant {...actions} />;
}
