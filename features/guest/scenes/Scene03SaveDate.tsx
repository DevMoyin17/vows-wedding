"use client";

import { useMemo, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useInvitation } from "../context";
import { inView, riseChild, reducedChild } from "../lib/motion";
import { useCountdown } from "../lib/useCountdown";
import { AddToCalendar } from "../components/AddToCalendar";
import { Photo } from "../components/Photo";
import { saveTheDatePhoto } from "../lib/photos";

/**
 * Scene 03 — save the date and the countdown. Each template composes it
 * after its Figma "05 — Countdown" / "03 — The date" frames:
 *
 *   royalty     "Until the wedding": four framed numbers over a dark portrait
 *   garden      an arched portrait and arch-topped numbers
 *   lace        a calendar card with the day circled
 *   coast       a boarding pass ("Vows Air · Wedding class")
 *   midnight    "By the numbers", a magazine spread
 *   terracotta  the portrait with the timer on it (original; also Velvet)
 */

const pad = (value: number) => String(value).padStart(2, "0");

function useSaveDate() {
  const { view } = useInvitation();
  const reduced = useReducedMotion();
  const target = useMemo(() => Date.parse(view.dates.iso), [view.dates.iso]);
  // null until mounted, so the server and first client render agree.
  const left = useCountdown(target);
  const married = left === 0;
  const n =
    left === null
      ? null
      : {
          days: Math.floor(left / 86400000),
          hours: Math.floor((left % 86400000) / 3600000),
          minutes: Math.floor((left % 3600000) / 60000),
          seconds: Math.floor((left % 60000) / 1000),
        };
  const units = [
    { value: n ? pad(n.days) : "--", label: "days" },
    { value: n ? pad(n.hours) : "--", label: "hours" },
    { value: n ? pad(n.minutes) : "--", label: "min" },
    { value: n ? pad(n.seconds) : "--", label: "sec" },
  ];
  const { city, timeZone } = view.content;
  return {
    view,
    n,
    units,
    married,
    city,
    timeZone,
    child: reduced ? reducedChild : riseChild,
    // Essential has one photo, on the hero: its countdown is plain colour.
    // Velvet's countdown is plain wine too: no photo behind the timer.
    photo:
      view.package === "essential" || view.template.slug === "velvet"
        ? undefined
        : saveTheDatePhoto(view.content),
    eventTime: view.events[0]?.time,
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

type Unit = { value: string; label: string };

function Timer({
  className,
  units,
  labels,
}: {
  className: string;
  units: Unit[];
  labels?: string[];
}) {
  return (
    <div className={className} role="timer" aria-label="Countdown to the wedding" aria-live="off">
      {units.map((u, i) => (
        <div className={`${className}-unit`} key={u.label}>
          <span className={`${className}-num`}>{u.value}</span>
          <span className={`${className}-label`}>{labels?.[i] ?? u.label}</span>
        </div>
      ))}
    </div>
  );
}

function CalendarButton({
  className,
  s,
}: {
  className: string;
  s: ReturnType<typeof useSaveDate>;
}) {
  if (s.married) return null;
  return <AddToCalendar className={className} />;
}

/** Year, month (1–12), day and weekday of the wedding in its own time zone. */
function dayParts(iso: string, timeZone: string) {
  const f = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  });
  const p = Object.fromEntries(f.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  const monthIndex = new Intl.DateTimeFormat("en-GB", { timeZone, month: "numeric" }).format(
    new Date(iso),
  );
  return {
    year: Number(p.year),
    month: Number(monthIndex),
    monthName: p.month,
    day: Number(p.day),
    weekday: p.weekday,
  };
}

/* ------------------------------------------------------------ royalty -- */

function Royalty() {
  const s = useSaveDate();
  const { view, photo, child, married } = s;
  return (
    <section
      className={`scene scene-save-date sd sd--royalty${photo ? "" : " sd--plain"}`}
      aria-label="Save the date"
    >
      {photo && (
        <>
          <Photo
            photo={photo}
            alt=""
            width={1080}
            height={1600}
            sizes="100vw"
            className="sd-royalty__bg"
          />
          <span className="sd-royalty__veil" aria-hidden="true" />
        </>
      )}
      <Stage className="sd-royalty__inner">
        <motion.p className="sd-kicker" variants={child}>
          The countdown
        </motion.p>
        <motion.h1 className="sd-title" variants={child}>
          {married ? "We’re married" : "Until the wedding"}
        </motion.h1>
        {!married && (
          <motion.div variants={child}>
            <Timer
              className="sd-grid"
              units={s.units}
              labels={["Days", "Hours", "Minutes", "Seconds"]}
            />
          </motion.div>
        )}
        <motion.p className="sd-when" variants={child}>
          {view.dates.long}
          {view.events[0] ? ` · ${view.events[0].time}` : ""}
        </motion.p>
        <motion.div variants={child}>
          <CalendarButton className="sd-btn sd-btn--outline" s={s} />
        </motion.div>
      </Stage>
    </section>
  );
}

/* ------------------------------------------------------------- garden -- */

function Garden() {
  const s = useSaveDate();
  const { view, photo, child, married } = s;
  return (
    <section className="scene scene-save-date sd sd--garden" aria-label="Save the date">
      <Stage className="sd-garden">
        {photo && (
          <motion.div className="sd-garden__arch" variants={child}>
            <Photo photo={photo} alt="" width={420} height={520} sizes="70vw" />
          </motion.div>
        )}
        <motion.p className="sd-kicker" variants={child}>
          Counting down
        </motion.p>
        <motion.h1 className="sd-title" variants={child}>
          {married ? "We’re married" : "Until the wedding"}
        </motion.h1>
        {!married && (
          <motion.div variants={child}>
            <Timer className="sd-arches" units={s.units} labels={["Days", "Hrs", "Min", "Sec"]} />
          </motion.div>
        )}
        <motion.p className="sd-when" variants={child}>
          {view.dates.long}
          {view.events[0] ? ` · ${view.events[0].time}` : ""}
        </motion.p>
        <motion.div variants={child}>
          <CalendarButton className="sd-btn" s={s} />
        </motion.div>
      </Stage>
    </section>
  );
}

/* --------------------------------------------------------------- lace -- */

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];

function Lace() {
  const s = useSaveDate();
  const { view, timeZone, n, child, married } = s;
  const d = dayParts(view.dates.iso, timeZone);
  // Monday-first grid: blanks before the 1st, then every day of the month
  const first = (new Date(Date.UTC(d.year, d.month - 1, 1)).getUTCDay() + 6) % 7;
  const length = new Date(Date.UTC(d.year, d.month, 0)).getUTCDate();
  const cells = [
    ...Array.from({ length: first }, () => 0),
    ...Array.from({ length }, (_, i) => i + 1),
  ];
  return (
    <section className="scene scene-save-date sd sd--lace" aria-label="Save the date">
      <Stage className="sd-lace">
        <motion.header className="save-date__head" variants={child}>
          <p className="kicker">Save the date</p>
          <h1 className="type-display">{d.weekday}</h1>
        </motion.header>
        <motion.div className="sd-lace__card" variants={child}>
          <p className="sd-lace__month">{d.monthName}</p>
          <p className="sd-lace__year">{d.year}</p>
          <div className="sd-lace__grid" aria-hidden="true">
            {WEEKDAYS.map((w, i) => (
              <span key={`w${i}`} className="sd-lace__wd">
                {w}
              </span>
            ))}
            {cells.map((c, i) => (
              <span key={i} className={c === d.day ? "sd-lace__day is-day" : "sd-lace__day"}>
                {c || ""}
              </span>
            ))}
          </div>
          <span className="sd-lace__dots" aria-hidden="true" />
          <p className="sd-lace__left" role="timer" aria-live="off">
            {married ? "We’re married" : n ? `${n.days} days to go` : " "}
          </p>
          {!married && n && (
            <p className="sd-lace__small">
              {n.hours} hours · {n.minutes} minutes
            </p>
          )}
          <p className="sd-lace__small">
            {view.dates.long}
            {view.events[0] ? ` · ${view.events[0].time}` : ""}
          </p>
          <CalendarButton className="sd-btn" s={s} />
        </motion.div>
      </Stage>
    </section>
  );
}

/* -------------------------------------------------------------- coast -- */

function Coast() {
  const s = useSaveDate();
  const { view, city, n, child, married } = s;
  const first = view.events[0];
  const code =
    city
      .replace(/[^a-z]/gi, "")
      .slice(0, 3)
      .toUpperCase() || "VOW";
  return (
    <section className="scene scene-save-date sd sd--coast" aria-label="Save the date">
      <Stage className="sd-coast">
        <motion.header className="save-date__head" variants={child}>
          <p className="kicker">Your ticket</p>
          <h1 className="type-display">Save the date</h1>
        </motion.header>
        <motion.article className="sd-pass" variants={child} aria-label="Boarding pass">
          <div className="sd-pass__band">
            <span>Vows Air · Wedding class</span>
            <span>{view.couple.initials}</span>
          </div>
          <div className="sd-pass__route">
            <div>
              <p className="sd-pass__label">From</p>
              <p className="sd-pass__city">You</p>
            </div>
            <span className="sd-pass__arrow" aria-hidden="true">
              →
            </span>
            <div className="sd-pass__to">
              <p className="sd-pass__label">To</p>
              <p className="sd-pass__city">{code}</p>
            </div>
          </div>
          <dl className="sd-pass__facts">
            <div>
              <dt>Date</dt>
              <dd>{view.dates.short.replace(/ · /g, ".")}</dd>
            </div>
            <div>
              <dt>Boarding</dt>
              <dd>{first?.time ?? "To follow"}</dd>
            </div>
            <div>
              <dt>Gate</dt>
              <dd>{first?.venue ?? city}</dd>
            </div>
            <div>
              <dt>Seat</dt>
              <dd>Reserved for you</dd>
            </div>
          </dl>
          <span className="sd-pass__barcode" aria-hidden="true" />
        </motion.article>
        <motion.p className="sd-coast__left" variants={child} role="timer" aria-live="off">
          {married
            ? "We’re married"
            : n
              ? `Boarding in ${n.days}d ${pad(n.hours)}h ${pad(n.minutes)}m`
              : " "}
        </motion.p>
        <motion.div variants={child}>
          <CalendarButton className="sd-btn" s={s} />
        </motion.div>
      </Stage>
    </section>
  );
}

/* ----------------------------------------------------------- midnight -- */

function Midnight() {
  const s = useSaveDate();
  const { view, n, child, married } = s;
  const rows = married
    ? [{ big: "01", text: "wedding, and it happened" }]
    : [
        { big: n ? String(n.days) : "--", text: "days until the wedding" },
        {
          big: n ? `${n.hours}:${pad(n.minutes)}` : "--",
          text: "hours and minutes to go",
        },
        {
          big: pad(view.events.length),
          text: view.events.length === 1 ? "moment to share" : "moments in one day",
        },
        { big: "2", text: "families becoming one" },
      ];
  return (
    <section className="scene scene-save-date sd sd--midnight" aria-label="Save the date">
      <Stage className="sd-midnight">
        <motion.header className="save-date__head" variants={child}>
          <p className="kicker">Save the date</p>
          <h1 className="type-display">By the numbers</h1>
        </motion.header>
        <motion.ol className="sd-numbers" variants={child} role="timer" aria-live="off">
          {rows.map((r) => (
            <li key={r.text}>
              <span className="sd-numbers__big">{r.big}</span>
              <span className="sd-numbers__text">{r.text}</span>
            </li>
          ))}
        </motion.ol>
        <motion.p className="sd-when" variants={child}>
          {view.dates.long}
          {view.events[0] ? ` · ${view.events[0].time}` : ""}
        </motion.p>
        <motion.div variants={child}>
          <CalendarButton className="sd-btn sd-btn--foil" s={s} />
        </motion.div>
      </Stage>
    </section>
  );
}

/* ---------------------------------------- terracotta + velvet (original) -- */

function Classic() {
  const s = useSaveDate();
  const { view, photo, child, married, eventTime } = s;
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

      <div className={`save-date__stage${photo ? "" : " save-date__stage--plain"}`}>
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
            <motion.div variants={child}>
              <ClassicTimer units={s.units} />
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
            <motion.div variants={child}>
              <CalendarButton className="save-date__cta" s={s} />
            </motion.div>
          )}
        </motion.div>
      </div>
    </section>
  );
}

/** The original timer markup (its styles live in each template stylesheet). */
function ClassicTimer({ units }: { units: Unit[] }) {
  return (
    <div
      className="save-date__timer"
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
    </div>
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

export function Scene03SaveDate() {
  const { view } = useInvitation();
  const Variant = VARIANTS[view.template.slug] ?? Classic;
  return <Variant />;
}
