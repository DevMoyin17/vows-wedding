/**
 * Captures real phone screens of the demo invitations for the landing page and
 * the design galleries (public/assets/marketing/screens/v4/*.webp), at the
 * size of an iPhone Pro Max (440 × 956 points, 3× pixels).
 *
 *   npm run build && npx next start -p 3100     # in another terminal
 *   PHASE=base      node scripts/capture-screens.mjs   # demos on their own packages
 *   PHASE=luxe      node scripts/capture-screens.mjs   # each design as Luxe opens it
 *   PHASE=signature node scripts/capture-screens.mjs   # each design as Signature opens it
 *
 * Each design is shown the way its package opens it: Luxe with the design's
 * own 3D envelope, Signature with the animated card, Essential with no
 * opening at all (straight onto the invitation). The luxe and signature
 * phases use the design previews (/designs/<template>/<package>), so no demo
 * has to change package.
 *
 * The folder is versioned: when the screens change, bump it (and SCREENS in
 * lib/invitation/screens.ts) so no browser or image cache keeps old ones.
 */
import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const BASE = process.env.BASE ?? "http://localhost:3100";
const OUT = "public/assets/marketing/screens/v4";
const VIEWPORT = { width: 440, height: 956 };

/** which demo shows each design */
const DEMOS = [
  ["royalty", "demo-essential"],
  ["garden", "demo-garden"],
  ["lace", "demo-lace"],
  ["coast", "demo-coast"],
  ["terracotta", "demo-signature"],
  ["velvet", "demo-luxe"],
  ["midnight", "demo-midnight"],
];
/** designs a package can't use are never shown with that package's opening */
const LUXE_ONLY = new Set(["velvet", "midnight"]);

/** [file name, path, what to wait for] per phase */
const PHASES = {
  base: [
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
    ...DEMOS.flatMap(([t, demo]) => [
      [`template-${t}-card`, `/i/${demo}/the-couple`, "page"],
      [`template-${t}-date`, `/i/${demo}/save-the-date`, "page"],
    ]),
  ],
  luxe: DEMOS.map(([t]) => [`template-${t}-luxe`, `/designs/${t}/luxe`, "envelope"]),
  signature: DEMOS.filter(([t]) => !LUXE_ONLY.has(t)).map(([t]) => [
    `template-${t}-signature`,
    `/designs/${t}/signature`,
    "gatefold",
  ]),
};

const phase = process.env.PHASE ?? "base";
const shots = PHASES[phase];
if (!shots) throw new Error(`PHASE must be one of ${Object.keys(PHASES).join(", ")}`);

await mkdir(OUT, { recursive: true });
// the real GPU: the 3D envelope needs WebGL2 that software rendering is too slow for
const browser = await chromium.launch({
  args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"],
});

const only = process.env.ONLY;
for (const [name, path, wait] of shots.filter(([n]) => !only || new RegExp(only).test(n))) {
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 3,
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
  // the design previews say so in a ribbon: not on the marketing screens
  await page.addStyleTag({ content: ".preview-ribbon{display:none!important}" });

  if (wait === "envelope") {
    await page.waitForSelector("[data-ready]", { timeout: 60_000 });
    await page.waitForTimeout(5000);
  } else if (wait === "gatefold") {
    await page.waitForSelector(".scene-gatefold", { timeout: 30_000 });
    await page.waitForTimeout(1500);
  } else {
    await page.waitForSelector(".page", { timeout: 30_000 });
    // let the scroll alignment, reveals and images settle
    await page.waitForTimeout(3500);
    await page.evaluate(() => document.fonts.ready);
  }

  const png = await page.screenshot({ type: "png" });
  // 3× is sharper than any phone frame on the site needs: keep 2× (880 × 1912)
  await sharp(png).resize(880, 1912).webp({ quality: 82 }).toFile(`${OUT}/${name}.webp`);
  console.log(`✓ ${name}`);
  await context.close();
}

await browser.close();
