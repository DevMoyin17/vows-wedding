/**
 * Builds the VOWS brand mark (a wine wax seal with a gold serif V) and every
 * icon the site serves: favicon.svg/.ico, PNG favicons, the apple touch icon
 * and the PWA icons. Run with `node scripts/build-brand-icons.mjs`.
 */
import { writeFile } from "node:fs/promises";
import sharp from "sharp";

const PAPER = "#f8f2eb";

/** Soft, slightly irregular wax-seal outline in a 64×64 box. */
function sealPath(cx = 32, cy = 32, r = 28) {
  const n = 180;
  const pts = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const rr = r + 1.25 * Math.sin(12 * t) + 0.55 * Math.sin(5 * t + 1.3) + 0.35 * Math.cos(3 * t);
    pts.push(`${(cx + rr * Math.cos(t)).toFixed(2)},${(cy + rr * Math.sin(t)).toFixed(2)}`);
  }
  return `M${pts.join("L")}Z`;
}

/** A high-contrast serif V: thick left stroke, hairline right, bracket serifs. */
const V_PATH =
  "M18.2 19.4H29.2V20.9H27.1L33.4 39.4L39.1 22.6Q39.6 20.9 37.6 20.9H36.3V19.4H44.4V20.9H43.6Q41.5 20.9 40.8 22.9L33.9 45.6H31.6L23.6 22.4Q23.1 20.9 21.6 20.9H18.2Z";

export const SEAL_D = sealPath();
export { V_PATH };

function markSvg({ size = 64, ring = true, background = null, scale = 1 } = {}) {
  const pad = (64 - 64 * scale) / 2;
  const bg = background ? `<rect width="64" height="64" fill="${background}"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">
<defs>
<radialGradient id="w" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#c13a55"/><stop offset=".55" stop-color="#a3263e"/><stop offset="1" stop-color="#6e1426"/></radialGradient>
<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1dfb8"/><stop offset=".5" stop-color="#d4b075"/><stop offset="1" stop-color="#a8844a"/></linearGradient>
</defs>
${bg}<g transform="translate(${pad} ${pad}) scale(${scale})">
<path d="${SEAL_D}" fill="url(#w)"/>
${ring ? `<circle cx="32" cy="32" r="21.5" fill="none" stroke="url(#g)" stroke-width="1.1" opacity=".85"/>` : ""}
<path d="${V_PATH}" fill="url(#g)"/>
</g>
</svg>`;
}

const png = (svg, size) =>
  sharp(Buffer.from(svg), { density: 72 * (size / 64) * 4 })
    .resize(size, size)
    .png()
    .toBuffer();

/** ICO file containing PNG images (supported by every current browser). */
function ico(images) {
  const header = Buffer.alloc(6 + images.length * 16);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, data }, i) => {
    const e = 6 + i * 16;
    header.writeUInt8(size >= 256 ? 0 : size, e);
    header.writeUInt8(size >= 256 ? 0 : size, e + 1);
    header.writeUInt16LE(1, e + 4);
    header.writeUInt16LE(32, e + 6);
    header.writeUInt32LE(data.length, e + 8);
    header.writeUInt32LE(offset, e + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...images.map((im) => im.data)]);
}

const out = (p) => new URL(`../public/${p}`, import.meta.url);

const full = markSvg();
const small = markSvg({ ring: false });

await writeFile(out("favicon.svg"), full);
await writeFile(out("icons/vows-mark.svg"), full);
await writeFile(out("icons/favicon-16.png"), await png(small, 16));
await writeFile(out("icons/favicon-32.png"), await png(small, 32));
await writeFile(
  out("favicon.ico"),
  ico([
    { size: 16, data: await png(small, 16) },
    { size: 32, data: await png(small, 32) },
    { size: 48, data: await png(full, 48) },
  ]),
);
await writeFile(
  out("icons/apple-touch-icon.png"),
  await png(markSvg({ background: PAPER, scale: 0.8 }), 180),
);
await writeFile(
  out("icons/icon-192.png"),
  await png(markSvg({ background: PAPER, scale: 0.86 }), 192),
);
await writeFile(
  out("icons/icon-512.png"),
  await png(markSvg({ background: PAPER, scale: 0.86 }), 512),
);
await writeFile(
  out("icons/icon-maskable-512.png"),
  await png(markSvg({ background: PAPER, scale: 0.62 }), 512),
);
console.log("Brand icons written.");
