"use client";

import { useEffect, useRef } from "react";

/**
 * A short confetti shower over the page: it falls for about four seconds,
 * fades out, then calls `onDone`. Colours come from the invitation's theme
 * (accent and metal) with soft whites, so it matches the couple's colours.
 * Skipped for guests who ask for reduced motion.
 */
const DURATION = 4000;
const FADE = 900;
const SPAWN_FOR = 1600;
const COUNT = 170;

type Piece = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  angle: number;
  spin: number;
  sway: number;
  phase: number;
  colour: string;
  round: boolean;
  born: number;
};

function themeColours(el: HTMLElement): string[] {
  const css = getComputedStyle(el);
  const v = (name: string) => css.getPropertyValue(name).trim();
  const accent = v("--tc-terracotta") || "#b4553c";
  const metal = v("--tc-gold") || "#c9a35a";
  return [accent, metal, metal, "#ffffff", "#f6e7d8", accent];
}

export function Confetti({ onDone }: { onDone: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const done = useRef(onDone);

  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      done.current();
      return;
    }

    const colours = themeColours(el);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = 0;
    let height = 0;
    const size = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      el.width = Math.round(width * dpr);
      el.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    window.addEventListener("resize", size);

    const scale = Math.min(1, width / 900) * 0.4 + 0.6;
    const pieces: Piece[] = Array.from({ length: COUNT }, () => ({
      x: Math.random() * width,
      y: -20 - Math.random() * 60,
      vx: (Math.random() - 0.5) * 60,
      vy: 90 + Math.random() * 140,
      w: (6 + Math.random() * 6) * scale,
      h: (9 + Math.random() * 8) * scale,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 8,
      sway: 20 + Math.random() * 40,
      phase: Math.random() * Math.PI * 2,
      colour: colours[Math.floor(Math.random() * colours.length)]!,
      round: Math.random() < 0.25,
      born: Math.random() * SPAWN_FOR,
    }));

    let start = 0;
    let last = 0;
    let frame = 0;
    const tick = (now: number) => {
      if (!start) start = last = now;
      const t = now - start;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      ctx.clearRect(0, 0, width, height);
      ctx.globalAlpha = t > DURATION - FADE ? Math.max(0, (DURATION - t) / FADE) : 1;

      for (const p of pieces) {
        if (t < p.born) continue;
        p.vy = Math.min(p.vy + 60 * dt, 260);
        p.y += p.vy * dt;
        p.x += (p.vx + Math.sin(t / 400 + p.phase) * p.sway) * dt;
        p.angle += p.spin * dt;
        if (p.y > height + 20) continue;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = p.colour;
        if (p.round) {
          ctx.beginPath();
          ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // the cosine flattens the piece as it turns, like paper flipping
          ctx.fillRect(
            -p.w / 2,
            (-p.h / 2) * Math.cos(p.angle * 1.7),
            p.w,
            p.h * Math.cos(p.angle * 1.7),
          );
        }
        ctx.restore();
      }

      if (t < DURATION) frame = requestAnimationFrame(tick);
      else done.current();
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", size);
    };
  }, []);

  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      className="confetti"
      style={{
        position: "fixed",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: "calc(var(--z-chrome) + 2)",
      }}
    />
  );
}
