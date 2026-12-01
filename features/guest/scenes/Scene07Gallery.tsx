"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useInvitation } from "../context";
import { inView, riseChild } from "../lib/motion";
import { Photo } from "../components/Photo";
import { Lightbox, type LightboxItem } from "../components/Lightbox";

/**
 * Scene 07 — Our Gallery · Emerald edition.
 * A continuous marquee of arched couple portraits on deep green.
 */
export function Scene07Gallery() {
  const { view } = useInvitation();
  const [lb, setLb] = useState<number | null>(null);

  const items: LightboxItem[] = view.content.gallery.flatMap((g) => {
    const photo = view.content.photos[g.photo];
    return photo ? [{ photo, alt: g.alt ?? photo.alt ?? "", photoKey: g.photo }] : [];
  });

  return (
    <section className="scene scene-gallery" aria-label="Our gallery">
      <motion.header
        className="scene-head"
        variants={riseChild}
        initial="initial"
        whileInView="animate"
        viewport={inView}
      >
        <p className="kicker">Moments</p>
        <h1 className="type-display">Our Gallery</h1>
      </motion.header>

      <div className="gallery-marquee">
        <div className="gallery-track">
          {[0, 1].map((copy) => (
            <div className="gallery-group" key={copy} aria-hidden={copy ? true : undefined}>
              {items.map((item, i) => (
                <button
                  type="button"
                  key={`${copy}-${item.photoKey}-${i}`}
                  className="keepsake"
                  onClick={() => setLb(i)}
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

      <Lightbox items={items} index={lb} onClose={() => setLb(null)} onIndex={(i) => setLb(i)} />
    </section>
  );
}
