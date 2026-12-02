"use client";

import { useState } from "react";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import type { Photo as PhotoData, StoryChapter } from "@/lib/invitation/schema";
import { useInvitation } from "../context";
import { inView, riseChild, reducedChild } from "../lib/motion";
import { headingsFor } from "../lib/headings";
import { Photo } from "../components/Photo";

function StoryCard({
  item,
  photo,
  child,
  reduced,
  wide = false,
}: {
  item: StoryChapter;
  photo?: PhotoData;
  child: Variants;
  reduced: boolean;
  wide?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const paragraphs = item.paragraphs;
  const visible = open ? paragraphs : paragraphs.slice(0, 1);

  return (
    <motion.li
      className={`letter-card${wide ? " letter-card--wide" : ""}`}
      variants={child}
      whileHover={reduced ? undefined : { y: -6 }}
      transition={{ type: "spring", stiffness: 280, damping: 22 }}
    >
      {photo && (
        <figure className="letter-card__photo">
          <Photo
            photo={photo}
            alt=""
            width={360}
            height={420}
            sizes="(min-width: 700px) 320px, 60vw"
          />
          <figcaption>{item.label}</figcaption>
        </figure>
      )}
      <div className="letter-card__heading">
        <p className="letter-card__date">{item.label}</p>
        <h2 className="letter-card__title">{item.title}</h2>
      </div>
      <div className="letter-card__body">
        {visible.map((paragraph, i) => (
          <p key={i}>{paragraph}</p>
        ))}
      </div>
      {paragraphs.length > 1 && (
        <button
          type="button"
          className="letter-card__more"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
        >
          {open ? "Read less" : "Read more"}
        </button>
      )}
    </motion.li>
  );
}

/**
 * Scene 04 — Letters from our love story · Emerald edition.
 * Three note cards and one wide wedding card, in cream and green.
 */
export function Scene04Letters() {
  const { view } = useInvitation();
  const reduced = useReducedMotion() ?? false;
  const child = reduced ? reducedChild : riseChild;
  const story = view.content.story;
  const chapters = story?.chapters ?? [];
  const head = headingsFor(view.template.slug).story;

  return (
    <section className="scene scene-letters" aria-label="Our story">
      <motion.header
        className="scene-head"
        variants={riseChild}
        initial="initial"
        whileInView="animate"
        viewport={inView}
      >
        <p className="kicker">{head.kicker}</p>
        <h1 className="type-display">{head.title}</h1>
        {story?.intro && <p className="story-intro">{story.intro}</p>}
      </motion.header>

      <motion.ol
        className="letters-list"
        variants={{ animate: { transition: { staggerChildren: 0.12, delayChildren: 0.15 } } }}
        initial="initial"
        whileInView="animate"
        viewport={inView}
      >
        {chapters.map((m, index) => (
          <StoryCard
            key={m.title}
            item={m}
            photo={m.photo ? view.content.photos[m.photo] : undefined}
            child={child}
            reduced={reduced}
            wide={index === 3}
          />
        ))}
      </motion.ol>
    </section>
  );
}
