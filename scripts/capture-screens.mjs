/**
 * Captures real phone screens of the three demo invitations for the landing
 * page (public/assets/marketing/screens/*.webp).
 *
 *   npm run build && npx next start -p 3100     # in another terminal
 *   node scripts/capture-screens.mjs             # BASE=http://localhost:3100 by default
 *
 * Re-run whenever a template's design changes so the landing page shows the
 * product as it really is.
 */
import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const BASE = process.env.BASE ?? "http://localhost:3100";
const OUT = "public/assets/marketing/screens";
const VIEWPORT = { width: 390, height: 844 };

/** [file name, path, what to wait for] */
const SHOTS = [
  ["luxe-opening", "/i/demo-luxe", "envelope"],
  ["signature-opening", "/i/demo-signature", "gatefold"],
  // Essential has no opening: guests land straight on the invitation
  ["essential-opening", "/i/demo-essential", "page"],
  ["luxe-card", "/i/demo-luxe/the-couple", "page"],
  ["signature-card", "/i/demo-signature/the-couple", "page"],
  ["essential-card", "/i/demo-essential/the-couple", "page"],
  ["signature-countdown", "/i/demo-signature/save-the-date", "page"],
  ["luxe-story", "/i/demo-luxe/our-story", "page"],
  ["signature-details", "/i/demo-signature/wedding-details", "page"],
  ["luxe-rsvp", "/i/demo-luxe/rsvp", "page"],
  ["signature-rsvp", "/i/demo-signature/rsvp", "page"],
  ["luxe-closing", "/i/demo-luxe/with-love", "page"],
  // one opening and one card per template, for the design gallery (/new).
  // The openings show each design's own 3D envelope, so capture them with the
  // demos set to Luxe (scripts/demos-luxe.sql), then put the packages back.
  ...[
    ["royalty", "demo-essential", "envelope"],
    ["garden", "demo-garden", "envelope"],
    ["lace", "demo-lace", "envelope"],
    ["coast", "demo-coast", "envelope"],
    ["terracotta", "demo-signature", "envelope"],
    ["velvet", "demo-luxe", "envelope"],
    ["midnight", "demo-midnight", "envelope"],
  ].flatMap(([t, demo, opening]) => [
    [`template-${t}-opening`, `/i/${demo}`, opening],
    [`template-${t}-card`, `/i/${demo}/the-couple`, "page"],
  ]),
];

await mkdir(OUT, { recursive: true });
// the real GPU: the 3D envelope needs WebGL2 that software rendering is too slow for
const browser = await chromium.launch({
  args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"],
});

const only = process.env.ONLY;
for (const [name, path, wait] of SHOTS.filter(([n]) => !only || new RegExp(only).test(n))) {
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
  });
  // section URLs land on the page directly (the envelope was "already opened")
  if (wait === "page") {
    await context.addInitScript(() => sessionStorage.setItem("vows:opened", "1"));
  }
  const page = await context.newPage();
  await page.goto(BASE + path, { waitUntil: "networkidle" });

  if (wait === "envelope") {
    await page.waitForSelector("[data-ready]", { timeout: 60_000 });
    await page.waitForTimeout(5000);
  } else if (wait === "gatefold") {
    await page.waitForSelector(".scene-gatefold", { timeout: 30_000 });
    await page.waitForTimeout(1200);
  } else {
    await page.waitForSelector(".page", { timeout: 30_000 });
    // let the scroll alignment, reveals and images settle
    await page.waitForTimeout(3500);
    await page.evaluate(() => document.fonts.ready);
  }

  const png = await page.screenshot({ type: "png" });
  await sharp(png).webp({ quality: 82 }).toFile(`${OUT}/${name}.webp`);
  console.log(`✓ ${name}`);
  await context.close();
}

await browser.close();
