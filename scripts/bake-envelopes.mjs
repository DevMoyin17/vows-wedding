/**
 * Pre-renders the first frame of every design's 3D envelope
 * (public/assets/three/posters/<theme>-<portrait|wide>.webp). The opening
 * shows this picture from the very first paint, then the live 3D scene takes
 * over on the same frame (Scene01Entrance3D's EnvelopePoster).
 *
 *   npm run build && npx next start -p 3100     # in another terminal
 *   node scripts/bake-envelopes.mjs              # BASE=http://localhost:3100
 *
 * Re-run whenever an envelope's look changes (themes.ts, EnvelopeCanvas).
 * The seal is baked blank: the page presses the couple's initials into it.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const BASE = process.env.BASE ?? "http://localhost:3100";
const DEMO = process.env.DEMO ?? "/demo-luxe";
const OUT = "public/assets/three/posters/v3"; // versioned: bump it with the page when they change
const THEMES = [
  "modern-royalty",
  "garden-romance",
  "heirloom-lace",
  "watercolour-coast",
  "terracotta-suede",
  "velvet-vows",
  "midnight-editorial",
];
/** the Figma frames the scene is framed on (openingGeometry PORTRAIT / WIDE) */
const LAYOUTS = [
  ["portrait", { width: 432, height: 768 }, { w: 864, h: 1536 }],
  ["wide", { width: 768, height: 432 }, { w: 1536, h: 864 }],
];

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({
  args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"],
});

const only = process.env.ONLY;
/** where each seal is drawn, as shares of the frame: the poster presses the initials there */
const seals = {};
for (const theme of THEMES.filter((t) => !only || new RegExp(only).test(t))) {
  for (const [layout, viewport, img] of LAYOUTS) {
    const context = await browser.newContext({
      viewport,
      deviceScaleFactor: 2,
      isMobile: layout === "portrait",
      hasTouch: layout === "portrait",
    });
    const page = await context.newPage();
    await page.goto(`${BASE}${DEMO}?theme=${theme}&e3d-bake`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-ready]", { timeout: 60_000 });
    await page.waitForTimeout(2500); // the 1.5 s settle, then a still frame
    const stage = page.locator(".e3d-stage");
    const box = await stage.boundingBox();
    if (!box || Math.abs(box.width / box.height - img.w / img.h) > 0.01) {
      throw new Error(
        `${theme} ${layout}: the stage is not the Figma frame's shape (${JSON.stringify(box)})`,
      );
    }
    // a clip of the page, not an element shot: element shots of the WebGL canvas
    // came back with the scene drawn into one quarter
    const png = await page.screenshot({ type: "png", clip: box });
    await sharp(png)
      .resize(img.w, img.h)
      .webp({ quality: 78, effort: 6 })
      .toFile(`${OUT}/${theme}-${layout}.webp`);
    const seal = await page.evaluate(() => window.__e3dSeal);
    if (seal) seals[`${theme}-${layout}`] = seal;
    console.log(`✓ ${theme}-${layout}`);
    await context.close();
  }
}

await browser.close();
{
  // ONLY=<theme> re-bakes some designs: keep the others' seals as they were
  const SEALS = "features/guest/three/envelope/poster-seals.json";
  const before = only ? JSON.parse(await readFile(SEALS, "utf8")) : {};
  const round = (n) => Math.round(n * 10000) / 10000;
  const out = {
    ...before,
    ...Object.fromEntries(
      Object.entries(seals).map(([k, v]) => [k, { x: round(v.x), y: round(v.y), r: round(v.r) }]),
    ),
  };
  await writeFile(SEALS, JSON.stringify(out, null, 2) + String.fromCharCode(10));
}
