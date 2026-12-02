"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useInvitation } from "../context";
import { inView, riseChild } from "../lib/motion";
import { headingsFor } from "../lib/headings";
import { Photo } from "../components/Photo";
import { Lightbox, type LightboxItem } from "../components/Lightbox";

/**
 * Scene 07 — the gallery. After each template's Figma "07 — Gallery" frame:
 *
 *   garden      "Little moments": two columns, alternate arches
 *   lace        "Photographs": mounted prints with italic captions
 *   coast       "Wish you'd seen this": a wall of tilted polaroids
 *   midnight    "Contact sheet": a cover shot over a numbered grid
 *   terracotta  a continuous marquee of portraits (original; also Velvet)
 *
 * Royalty (Essential) has no gallery.
 */
type Item = LightboxItem & { caption?: string };

const GRID = new Set(["garden", "lace", "coast", "midnight"]);

export function Scene07Gallery() {
  const { view } = useInvitation();
  const [lb, setLb] = useState<number | null>(null);
  const slug = view.template.slug;
  const head = headingsFor(slug).gallery;

  const items: Item[] = view.content.gallery.flatMap((g) => {
    const photo = view.content.photos[g.photo];
    return photo
      ? [{ photo, alt: g.alt ?? photo.alt ?? "", photoKey: g.photo, caption: g.caption }]
      : [];
  });

  return (
    <section className={`scene scene-gallery gl gl--${slug}`} aria-label="Our gallery">
      <motion.header
        className="scene-head"
        variants={riseChild}
        initial="initial"
        whileInView="animate"
        viewport={inView}
      >
        <p className="kicker">{head.kicker}</p>
        <h1 className="type-display">{head.title}</h1>
      </motion.header>

      {GRID.has(slug) ? (
        <Grid items={items} slug={slug} onOpen={setLb} />
      ) : (
        <Marquee items={items} onOpen={setLb} />
      )}

      <Lightbox items={items} index={lb} onClose={() => setLb(null)} onIndex={(i) => setLb(i)} />
    </section>
  );
}

function Grid({
  items,
  slug,
  onOpen,
}: {
  items: Item[];
  slug: string;
  onOpen: (i: number) => void;
}) {
  // Midnight leads with a cover shot; everything else is a plain grid.
  const cover = slug === "midnight" ? items[0] : undefined;
  const rest = cover ? items.slice(1) : items;
  const offset = cover ? 1 : 0;

  return (
    <motion.div
      className="gl-grid"
      variants={{ animate: { transition: { staggerChildren: 0.06, delayChildren: 0.1 } } }}
      initial="initial"
      whileInView="animate"
      viewport={inView}
    >
      {cover && (
        <motion.figure className="gl-cover" variants={riseChild}>
          <button type="button" onClick={() => onOpen(0)} aria-label={`View ${cover.alt}`}>
            <Photo photo={cover.photo} alt={cover.alt} width={720} height={520} sizes="100vw" />
          </button>
          <figcaption>Cover shot{cover.caption ? ` — ${cover.caption}` : ""}</figcaption>
        </motion.figure>
      )}
      <ul className="gl-list">
        {rest.map((item, i) => (
          <motion.li className="gl-item" key={`${item.photoKey}-${i}`} variants={riseChild}>
            <button
              type="button"
              className="gl-print"
              onClick={() => onOpen(i + offset)}
              aria-label={`View ${item.alt || item.caption || "photo"}`}
            >
              <span className="gl-print__img">
                <Photo
                  photo={item.photo}
                  alt={item.alt}
                  width={360}
                  height={440}
                  sizes="(min-width: 700px) 260px, 50vw"
                />
              </span>
              <span className="gl-print__caption">
                {slug === "midnight" ? String(i + offset + 1).padStart(2, "0") : item.caption}
              </span>
            </button>
          </motion.li>
        ))}
      </ul>
    </motion.div>
  );
}

function Marquee({ items, onOpen }: { items: Item[]; onOpen: (i: number) => void }) {
  return (
    <div className="gallery-marquee">
      <div className="gallery-track">
        {[0, 1].map((copy) => (
          <div className="gallery-group" key={copy} aria-hidden={copy ? true : undefined}>
            {items.map((item, i) => (
              <button
                type="button"
                key={`${copy}-${item.photoKey}-${i}`}
                className="keepsake"
                onClick={() => onOpen(i)}
                aria-label={`View ${item.alt}`}
                tabIndex={copy ? -1 : undefined}
              >
                <span className="keepsake__printwrap">
                  <Photo
                    photo={item.photo}
                    alt={item.alt}
                    width={320}
                    height={400}
                    className="keepsake__photo"
                  />
                </span>
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
