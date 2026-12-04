"use client";

/* eslint-disable @next/next/no-img-element -- small decorative artwork drawn with blend modes; next/image adds nothing here */
import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import { useInvitation } from "../context";
import { inView, riseChild, reducedChild } from "../lib/motion";
import { Photo } from "../components/Photo";
import { WaxSeal } from "../components/WaxSeal";
import { Flourish } from "../components/Flourish";
import { StackedNames } from "../components/StackedNames";

/**
 * Scene 02 — the couple. Every template composes it differently, after the
 * Figma "02 — Couple Reveal" frames (04 — Templates):
 *
 *   royalty     full-bleed portrait, names in white over it
 *   garden      arched portrait with a floral corner
 *   lace        a lace-bordered card with rose corners and an oval portrait
 *   coast       a polaroid with a postage stamp, script names
 *   velvet      oval portrait in a double gold ring on wine
 *   midnight    a magazine cover with a table of contents
 *   terracotta  the paper card (the original design)
 */
type Actions = { onNext: () => void; onRsvp: () => void };

const DECOR = "/assets/templates";

function useCouple() {
  const { view, sections } = useInvitation();
  const reduced = useReducedMotion();
  const { families, requestLine, photos, heroPhoto } = view.content;
  return {
    view,
    sections,
    child: reduced ? reducedChild : riseChild,
    hero: heroPhoto ? photos[heroPhoto] : undefined,
    families,
    requestLine,
    rsvpLabel: "RSVP",
  };
}

/** Staggered reveal for whatever the variant renders. */
function Stage({ className, children }: { className: string; children: ReactNode }) {
  return (
    <motion.div
      className={className}
      variants={{ animate: { transition: { staggerChildren: 0.1, delayChildren: 0.05 } } }}
      initial="initial"
      whileInView="animate"
      viewport={inView}
    >
      {children}
    </motion.div>
  );
}

function Families() {
  const { families } = useCouple();
  if (!families.bride && !families.groom) return null;
  return (
    <p className="cv-families">
      {families.bride && <span>{families.bride}</span>}
      {families.bride && families.groom && <span className="cv-families__amp">and</span>}
      {families.groom && <span>{families.groom}</span>}
    </p>
  );
}

function Actions({ onNext, onRsvp, light = false }: Actions & { light?: boolean }) {
  const { rsvpLabel, view } = useCouple();
  return (
    <div className="cv-actions">
      <button
        type="button"
        className={`vbtn ${light ? "vbtn--onphoto" : "vbtn--foil"} cv-cta`}
        onClick={onNext}
      >
        See the details
      </button>
      {/* the couple may switch replies off */}
      {view.features.rsvp && (
        <button type="button" className="vbtn vbtn--ghost cv-cta cv-cta--rsvp" onClick={onRsvp}>
          {rsvpLabel}
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ royalty -- */

function Royalty(actions: Actions) {
  const { view, hero, child, requestLine } = useCouple();
  return (
    <section className="scene scene-card cv cv--royalty" aria-label="The invitation">
      <div className="cv-royalty__photo" aria-hidden="true">
        <Photo photo={hero} width={900} height={1300} sizes="100vw" preload />
      </div>
      <Stage className="cv-royalty__copy">
        <motion.p className="cv-overline" variants={child}>
          Together with their families
        </motion.p>
        <motion.h1 className="cv-names" variants={child}>
          <StackedNames
            first={view.couple.first}
            second={view.couple.second}
            ampClassName="cv-amp"
          />
        </motion.h1>
        <motion.p className="cv-request" variants={child}>
          {requestLine}
        </motion.p>
        <motion.p className="cv-date" variants={child}>
          <span>{view.dates.short}</span>
          <span>{view.content.city}</span>
        </motion.p>
        <motion.div variants={child}>
          <Actions {...actions} light />
        </motion.div>
      </Stage>
    </section>
  );
}

/* ------------------------------------------------------------- garden -- */

function Garden(actions: Actions) {
  const { view, hero, child, requestLine } = useCouple();
  return (
    <section className="scene scene-card cv cv--garden" aria-label="The invitation">
      <Stage className="cv-garden">
        <motion.div className="cv-garden__arch" variants={child}>
          <img className="cv-floral cv-floral--tl" src={`${DECOR}/garden-floral.webp`} alt="" />
          <Photo photo={hero} width={330} height={360} preload />
        </motion.div>
        <motion.p className="cv-overline" variants={child}>
          Together with their families
        </motion.p>
        <motion.h1 className="cv-names cv-names--stacked" variants={child}>
          <StackedNames
            first={view.couple.first}
            second={view.couple.second}
            ampClassName="cv-amp"
          />
        </motion.h1>
        <motion.p className="cv-request" variants={child}>
          {requestLine}
        </motion.p>
        <motion.p className="cv-date cv-date--ruled" variants={child}>
          <span>{view.dates.short}</span>
          <span>{view.content.city}</span>
        </motion.p>
        <motion.div variants={child}>
          <Actions {...actions} />
        </motion.div>
      </Stage>
    </section>
  );
}

/* --------------------------------------------------------------- lace -- */

function Lace(actions: Actions) {
  const { view, hero, child, requestLine } = useCouple();
  return (
    <section className="scene scene-card cv cv--lace" aria-label="The invitation">
      <Stage className="cv-lace">
        <img className="cv-floral cv-floral--tl" src={`${DECOR}/lace-floral.webp`} alt="" />
        <img className="cv-floral cv-floral--br" src={`${DECOR}/lace-floral.webp`} alt="" />
        <motion.article className="cv-lace__card" variants={child}>
          <div className="cv-lace__oval">
            <Photo photo={hero} width={180} height={230} preload />
          </div>
          <Families />
          <p className="cv-request">{requestLine}</p>
          <span className="cv-pearls" aria-hidden="true" />
          <h1 className="cv-names cv-names--line">
            <StackedNames
              first={view.couple.first}
              second={view.couple.second}
              ampClassName="cv-amp"
            />
          </h1>
          <p className="cv-date">{view.dates.footer}</p>
          <Actions {...actions} />
        </motion.article>
      </Stage>
    </section>
  );
}

/* -------------------------------------------------------------- coast -- */

function Coast(actions: Actions) {
  const { view, hero, child } = useCouple();
  return (
    <section className="scene scene-card cv cv--coast" aria-label="The invitation">
      <img className="cv-floral cv-floral--tl" src={`${DECOR}/coast-floral.webp`} alt="" />
      <Stage className="cv-coast">
        <motion.div className="cv-coast__polaroid" variants={child}>
          <Photo photo={hero} width={300} height={330} preload />
          <img className="cv-coast__stamp" src={`${DECOR}/coast-stamp.webp`} alt="" />
          <span className="cv-coast__seal" aria-hidden="true">
            <WaxSeal size={56} alt="" />
          </span>
        </motion.div>
        <motion.h1 className="cv-names cv-names--script" variants={child}>
          <StackedNames
            first={view.couple.first}
            second={view.couple.second}
            ampClassName="cv-amp"
          />
        </motion.h1>
        <motion.p className="cv-request" variants={child}>
          are getting married, and you&apos;re invited
        </motion.p>
        <motion.p className="cv-date" variants={child}>
          {view.dates.footer}
        </motion.p>
        <motion.div variants={child}>
          <Actions {...actions} />
        </motion.div>
      </Stage>
    </section>
  );
}

/* ------------------------------------------------------------- velvet -- */

function Velvet(actions: Actions) {
  const { view, hero, child, requestLine } = useCouple();
  return (
    <section className="scene scene-card cv cv--velvet" aria-label="The invitation">
      <img className="cv-floral cv-floral--tl" src={`${DECOR}/velvet-floral.webp`} alt="" />
      <Stage className="cv-velvet">
        <motion.p className="cv-overline" variants={child}>
          A celebration of love
        </motion.p>
        <motion.div className="cv-velvet__ring" variants={child}>
          <Photo photo={hero} width={240} height={310} preload />
        </motion.div>
        <motion.h1 className="cv-names cv-names--stacked" variants={child}>
          <StackedNames
            first={view.couple.first}
            second={view.couple.second}
            ampClassName="cv-amp cv-amp--word"
          />
        </motion.h1>
        <motion.p className="cv-request" variants={child}>
          {requestLine}
        </motion.p>
        <motion.p className="cv-date" variants={child}>
          {view.dates.footer}
        </motion.p>
        <motion.div variants={child}>
          <Actions {...actions} />
        </motion.div>
      </Stage>
    </section>
  );
}

/* ----------------------------------------------------------- midnight -- */

function Midnight(actions: Actions) {
  const { view, hero, child, sections } = useCouple();
  const month = new Intl.DateTimeFormat("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: view.content.timeZone,
  }).format(new Date(view.dates.iso));
  // the cover lines: the next few sections, as a magazine's contents
  const contents = sections.filter((s) => s.n > 2 && s.n < 9).slice(0, 4);
  return (
    <section className="scene scene-card cv cv--midnight" aria-label="The invitation">
      <div className="cv-midnight__photo" aria-hidden="true">
        <Photo photo={hero} width={900} height={1300} sizes="100vw" preload />
      </div>
      <Stage className="cv-midnight">
        <motion.p className="cv-midnight__mast" variants={child}>
          The Wedding
        </motion.p>
        <motion.p className="cv-midnight__issue" variants={child}>
          <span>Vol. 01 · Issue</span>
          <span>{month}</span>
        </motion.p>
        <div className="cv-midnight__foot">
          <motion.p className="cv-overline" variants={child}>
            Exclusive
          </motion.p>
          <motion.h1 className="cv-names" variants={child}>
            <StackedNames
              first={view.couple.first}
              second={view.couple.second}
              ampClassName="cv-amp"
            />
          </motion.h1>
          <motion.p className="cv-request" variants={child}>
            “We&apos;d love you there.” The couple invite you to {view.content.city},{" "}
            {view.dates.long.replace(/^[A-Za-z]+, /, "")}.
          </motion.p>
          <motion.ol className="cv-midnight__contents" variants={child}>
            {contents.map((s, i) => (
              <li key={s.id}>
                <span>p.0{i * 2 + 3}</span> {s.label}
              </li>
            ))}
          </motion.ol>
          <motion.div variants={child}>
            <Actions {...actions} light />
          </motion.div>
        </div>
      </Stage>
    </section>
  );
}

/* ---------------------------------------------- terracotta (original) -- */

function PaperCard({ onNext, onRsvp }: Actions) {
  const { view, hero, child, families, requestLine, rsvpLabel } = useCouple();
  const reduced = useReducedMotion();
  return (
    <section className="scene scene-card" aria-label="The invitation">
      <Stage className="scene-card__stage">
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
              <StackedNames
                first={view.couple.first}
                second={view.couple.second}
                ampClassName="invite-card__amp"
                nameClassName="invite-card__name"
              />
            </h1>
            <p className="invite-card__date">{view.dates.footer}</p>
            <div className="invite-card__actions">
              <button type="button" className="vbtn vbtn--foil invite-card__cta" onClick={onNext}>
                See the details
              </button>
              {view.features.rsvp && (
                <button
                  type="button"
                  className="vbtn vbtn--white invite-card__cta"
                  onClick={onRsvp}
                >
                  {rsvpLabel}
                </button>
              )}
            </div>
          </div>
        </motion.article>
      </Stage>
    </section>
  );
}

const VARIANTS = {
  royalty: Royalty,
  garden: Garden,
  lace: Lace,
  coast: Coast,
  velvet: Velvet,
  midnight: Midnight,
  terracotta: PaperCard,
} as const;

export function Scene02Card(actions: Actions) {
  const { view } = useInvitation();
  const Variant = VARIANTS[view.template.slug] ?? PaperCard;
  return <Variant {...actions} />;
}
