"use client";

import { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useInvitation } from "../context";
import { inView, riseChild, reducedChild } from "../lib/motion";
import { useCountdown } from "../lib/useCountdown";
import { downloadWeddingIcs } from "../lib/calendar";
import { Photo } from "../components/Photo";

const pad = (value: number) => String(value).padStart(2, "0");

/**
 * Scene 03 — The Countdown.
 * The section heading sits above a cinematic couple portrait; the live timer,
 * date and add-to-calendar action sit on the photograph.
 */
export function Scene03SaveDate() {
  const { view } = useInvitation();
  const reduced = useReducedMotion();
  const child = reduced ? reducedChild : riseChild;
  const target = useMemo(() => Date.parse(view.dates.iso), [view.dates.iso]);
  // null until mounted, so the server and first client render agree.
  const left = useCountdown(target);
  const married = left === 0;

  const units =
    left === null
      ? [
          { value: "--", label: "days" },
          { value: "--", label: "hours" },
          { value: "--", label: "min" },
          { value: "--", label: "sec" },
        ]
      : [
          { value: pad(Math.floor(left / 86400000)), label: "days" },
          { value: pad(Math.floor((left % 86400000) / 3600000)), label: "hours" },
          { value: pad(Math.floor((left % 3600000) / 60000)), label: "min" },
          { value: pad(Math.floor((left % 60000) / 1000)), label: "sec" },
        ];
  const eventTime = view.events[0]?.time;
  const { photos, saveTheDatePhoto } = view.content;
  const photo = saveTheDatePhoto ? photos[saveTheDatePhoto] : undefined;

  return (
    <section className="scene scene-save-date" aria-label="Save the date">
      <motion.header
        className="save-date__head"
        variants={riseChild}
        initial="initial"
        whileInView="animate"
        viewport={inView}
      >
        <p className="kicker">Save the date</p>
        <h1 className="type-display">{married ? "The Celebration" : "The Countdown"}</h1>
      </motion.header>

      <div className="save-date__stage">
        <Photo
          photo={photo}
          alt=""
          width={1536}
          height={1024}
          sizes="100vw"
          className="save-date__photo"
          loading="lazy"
        />
        <div className="save-date__veil" aria-hidden="true" />

        <motion.div
          className="save-date__content"
          initial="initial"
          whileInView="animate"
          viewport={inView}
          variants={{ animate: { transition: { staggerChildren: 0.1, delayChildren: 0.12 } } }}
        >
          {married ? (
            <motion.p className="save-date__married" variants={child}>
              We’re married
            </motion.p>
          ) : (
            <motion.div
              className="save-date__timer"
              variants={child}
              role="timer"
              aria-label="Countdown to the wedding"
              aria-live="off"
            >
              {units.map((unit) => (
                <div className="save-date__unit" key={unit.label}>
                  <span className="save-date__num">{unit.value}</span>
                  <span className="save-date__label">{unit.label}</span>
                </div>
              ))}
            </motion.div>
          )}

          <motion.p className="save-date__when" variants={child}>
            {view.dates.long}
            {eventTime ? ` · ${eventTime}` : ""}
          </motion.p>

          {married ? (
            <motion.p className="save-date__married-note" variants={child}>
              Thank you for celebrating with us.
            </motion.p>
          ) : (
            <motion.button
              type="button"
              className="save-date__cta"
              variants={child}
              onClick={() => downloadWeddingIcs(view)}
            >
              Add to calendar
            </motion.button>
          )}
        </motion.div>
      </div>
    </section>
  );
}
