import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { notFound } from "next/navigation";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { getInvitationView } from "@/lib/invitation/load";

/**
 * GET /i/<slug>/preview.jpg: the link preview for an invitation, what
 * WhatsApp, iMessage and social apps show when a guest receives a link to any
 * page of it. The couple's names, date and city on the template's paper,
 * beside their hero portrait in an arched frame.
 *
 * A JPEG well under 300 KB: WhatsApp drops preview images larger than that
 * (the PNG the renderer makes is about 400 KB), and shows only the text.
 *
 * A plain route (rather than the opengraph-image file convention) so every
 * page of the invitation, envelope or section, points at the same URL.
 */
const size = { width: 1200, height: 630 };

const font = (file: string) => readFile(join(process.cwd(), "assets/og-fonts", file));
const fontsPromise = Promise.all([
  font("CormorantGaramond-Medium.ttf"),
  font("GreatVibes-Regular.ttf"),
  font("DMSans-SemiBold.ttf"),
]);

/**
 * The portrait as a JPEG data URL. Any format the couple uploaded (WebP too,
 * which the renderer cannot read) is converted and sized for the frame.
 */
async function portrait(src: string | undefined): Promise<string | null> {
  if (!src) return null;
  try {
    const bytes = src.startsWith("/")
      ? await readFile(join(process.cwd(), "public", new URL(src, "http://local").pathname))
      : Buffer.from(await (await fetch(src, { signal: AbortSignal.timeout(4000) })).arrayBuffer());
    const jpeg = await sharp(bytes)
      .rotate()
      .resize(840, 1068, { fit: "cover" })
      .jpeg({ quality: 85 })
      .toBuffer();
    return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
  } catch {
    return null;
  }
}

export async function GET(_request: Request, ctx: RouteContext<"/i/[slug]/preview.jpg">) {
  const { slug } = await ctx.params;
  const view = await getInvitationView(slug);
  if (!view) notFound();

  const { preview: c } = view.template;
  const hero = view.content.heroPhoto ? view.content.photos[view.content.heroPhoto] : undefined;
  const [photo, [display, script, body]] = await Promise.all([portrait(hero?.src), fontsPromise]);
  const place = [view.content.city, view.content.country].filter(Boolean).join(", ");

  const png = new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        padding: 36,
        gap: 36,
        background: c.background,
      }}
    >
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 30,
          border: `2px solid ${c.gold}`,
          background: c.paper,
          padding: "40px 36px",
          textAlign: "center",
        }}
      >
        <div
          style={{
            fontFamily: "DM Sans",
            fontSize: 17,
            letterSpacing: 5,
            color: c.accent,
            textTransform: "uppercase",
          }}
        >
          You are invited to the wedding of
        </div>
        <div
          style={{
            marginTop: 22,
            fontFamily: "Cormorant Garamond",
            fontSize: 82,
            lineHeight: 1,
            letterSpacing: 6,
            color: c.accent,
            textTransform: "uppercase",
          }}
        >
          {view.couple.first}
        </div>
        <div
          style={{
            fontFamily: "Great Vibes",
            fontSize: 64,
            lineHeight: 1.1,
            color: c.gold,
          }}
        >
          &amp;
        </div>
        <div
          style={{
            fontFamily: "Cormorant Garamond",
            fontSize: 82,
            lineHeight: 1,
            letterSpacing: 6,
            color: c.accent,
            textTransform: "uppercase",
          }}
        >
          {view.couple.second}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 26 }}>
          <div style={{ width: 70, height: 2, background: c.gold }} />
          <svg width="16" height="16" viewBox="0 0 24 24">
            <path
              d="M12 21 C 4 15 2 11 4.5 7.8 C 6.8 5 10.4 5.8 12 8.4 C 13.6 5.8 17.2 5 19.5 7.8 C 22 11 20 15 12 21 Z"
              fill={c.accent}
            />
          </svg>
          <div style={{ width: 70, height: 2, background: c.gold }} />
        </div>
        <div
          style={{
            marginTop: 22,
            fontFamily: "DM Sans",
            fontSize: 19,
            letterSpacing: 4,
            color: c.ink,
            textTransform: "uppercase",
          }}
        >
          {view.dates.long}
        </div>
        {place && (
          <div
            style={{
              marginTop: 8,
              fontFamily: "Cormorant Garamond",
              fontSize: 26,
              color: c.ink,
              opacity: 0.75,
            }}
          >
            {place}
          </div>
        )}
      </div>

      {photo && (
        <div
          style={{
            width: 420,
            display: "flex",
            padding: 10,
            borderRadius: "220px 220px 30px 30px",
            border: `2px solid ${c.gold}`,
            background: c.paper,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- rendered by next/og, not the browser */}
          <img
            src={photo}
            alt=""
            width={396}
            height={534}
            style={{ objectFit: "cover", borderRadius: "210px 210px 22px 22px" }}
          />
        </div>
      )}
    </div>,
    {
      ...size,
      fonts: [
        { name: "Cormorant Garamond", data: display, weight: 500, style: "normal" },
        { name: "Great Vibes", data: script, weight: 400, style: "normal" },
        { name: "DM Sans", data: body, weight: 600, style: "normal" },
      ],
    },
  );

  const jpeg = await sharp(Buffer.from(await png.arrayBuffer()))
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer();
  return new Response(new Uint8Array(jpeg), {
    headers: {
      "Content-Type": "image/jpeg",
      "Content-Length": String(jpeg.length),
      // shared caches keep it; WhatsApp and friends fetch it once per link
      "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
