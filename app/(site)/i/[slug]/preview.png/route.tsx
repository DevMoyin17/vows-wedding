import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { notFound } from "next/navigation";
import { ImageResponse } from "next/og";
import { getInvitationView } from "@/lib/invitation/load";

/**
 * GET /i/<slug>/preview.png: the link preview for an invitation, what
 * WhatsApp, iMessage and social apps show when a guest receives a link to any
 * page of it. The couple's names, date and city on the template's paper,
 * beside their hero portrait in an arched frame.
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

const MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
};

/** The portrait as a data URL (JPEG/PNG only: the renderer cannot read WebP). */
async function portrait(src: string | undefined): Promise<string | null> {
  if (!src) return null;
  const mime = MIME[extname(new URL(src, "http://local").pathname).toLowerCase()];
  if (!mime) return null;
  try {
    const bytes = src.startsWith("/")
      ? await readFile(join(process.cwd(), "public", src))
      : Buffer.from(await (await fetch(src, { signal: AbortSignal.timeout(4000) })).arrayBuffer());
    return `data:${mime};base64,${bytes.toString("base64")}`;
  } catch {
    return null;
  }
}

export async function GET(_request: Request, ctx: RouteContext<"/i/[slug]/preview.png">) {
  const { slug } = await ctx.params;
  const view = await getInvitationView(slug);
  if (!view) notFound();

  const { preview: c } = view.template;
  const hero = view.content.heroPhoto ? view.content.photos[view.content.heroPhoto] : undefined;
  const [photo, [display, script, body]] = await Promise.all([portrait(hero?.src), fontsPromise]);
  const place = [view.content.city, view.content.country].filter(Boolean).join(", ");

  return new ImageResponse(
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
      headers: {
        // shared caches keep it; WhatsApp and friends fetch it once per link
        "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      },
      fonts: [
        { name: "Cormorant Garamond", data: display, weight: 500, style: "normal" },
        { name: "Great Vibes", data: script, weight: 400, style: "normal" },
        { name: "DM Sans", data: body, weight: 600, style: "normal" },
      ],
    },
  );
}
