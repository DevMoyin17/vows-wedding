"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useInvitation } from "../context";
import { inView, riseChild, reducedChild } from "../lib/motion";
import { directionsUrl } from "../lib/maps";
import { dressPalette } from "@/lib/invitation/theme";
import { AddToCalendar } from "../components/AddToCalendar";
import { EventIcon } from "../components/EventIcon";

const COUNT_WORDS = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
];

/** "Three moments across one day", counted from the real events. */
function eventsIntro(count: number): string {
  const word = COUNT_WORDS[count] ?? String(count);
  return count === 1
    ? "One moment, one day to remember."
    : `${word} moments across one day, in the order they happen.`;
}

/**
 * Scene 06 — Locations & dress code · Emerald edition.
 * A green locations band with one card per ceremony, followed by the cream
 * dress code panel (when the invitation has one).
 */
export function Scene06Details() {
  const { view } = useInvitation();
  const reduced = useReducedMotion();
  const child = reduced ? reducedChild : riseChild;
  const dress = view.features.dressCode ? view.content.dressCode : undefined;
  // the couple's colour code, or the invitation's own colours; always matching the invitation
  const palette = dress ? dressPalette(view.template.slug, view.content.theme, dress.palette) : [];
  const paletteLabel = palette.length
    ? `Colour palette: ${palette.map((c) => c.name.toLowerCase()).join(", ")}`
    : undefined;

  return (
    <section className="scene scene-details" aria-label="Wedding details">
      <div className="details-band details-band--locations">
        <motion.header
          className="scene-head"
          variants={riseChild}
          initial="initial"
          whileInView="animate"
          viewport={inView}
        >
          <p className="kicker">The details</p>
          <h1 className="type-display">Locations</h1>
          <p className="story-intro">{eventsIntro(view.events.length)}</p>
        </motion.header>

        <motion.div
          className="details-list"
          variants={{ animate: { transition: { staggerChildren: 0.1, delayChildren: 0.12 } } }}
          initial="initial"
          whileInView="animate"
          viewport={inView}
        >
          {view.events.map((e, index) => (
            <motion.article
              className="venue-card"
              key={`${e.label}-${e.venue}`}
              variants={child}
              whileHover={reduced ? undefined : { y: -7, rotate: -0.35 }}
              whileTap={reduced ? undefined : { scale: 0.99 }}
              transition={{ type: "spring", stiffness: 260, damping: 20 }}
            >
              <EventIcon label={e.label} />
              <p className="venue-card__time">{e.time}</p>
              <p className="venue-card__label">{e.label}</p>
              <h2>{e.venue}</h2>
              <p className="venue-card__meta">{e.address}</p>
              <div className="venue-card__actions">
                {view.features.directions && (
                  <a
                    className="vbtn vbtn--ink"
                    href={directionsUrl(e)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Directions
                  </a>
                )}
                <AddToCalendar className="vbtn vbtn--white" event={index} label="Calendar" />
              </div>
            </motion.article>
          ))}
        </motion.div>
      </div>

      {dress && (
        <div className="details-band details-band--dress">
          <motion.article
            className="dress-card dress-card--code"
            variants={child}
            initial="initial"
            whileInView="animate"
            viewport={inView}
            whileHover={reduced ? undefined : { y: -6 }}
            whileTap={reduced ? undefined : { scale: 0.995 }}
            transition={{ type: "spring", stiffness: 260, damping: 20 }}
          >
            <div className="dress-card__copy">
              {dress.eyebrow && <p className="dress-card__eyebrow">{dress.eyebrow}</p>}
              <h2 className="dress-card__title">{dress.title}</h2>
              {dress.intro && <p className="dress-card__copytext">{dress.intro}</p>}
              {dress.guide && <p className="dress-card__copytext">{dress.guide}</p>}
            </div>
            {palette.length > 0 && (
              <div className="dress-card__palette">
                <div className="dress-palette" role="group" aria-label={paletteLabel}>
                  {palette.map((colour) => (
                    <div className="dress-swatch" key={colour.name}>
                      <span
                        className="dress-swatch__chip"
                        style={{ background: colour.color }}
                        aria-hidden="true"
                      />
                      <span className="dress-swatch__label">{colour.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.article>
        </div>
      )}
    </section>
  );
}
