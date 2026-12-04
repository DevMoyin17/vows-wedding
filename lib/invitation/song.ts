/**
 * A song link from Spotify, Apple Music or YouTube, turned into the service's
 * own embeddable player. No API and no key: these are the public embed URLs
 * each service documents. The audio stays with the service (guests not signed
 * in to Spotify hear a preview), so this sits beside an uploaded song rather
 * than replacing it.
 */
export type SongEmbed = {
  provider: "spotify" | "apple" | "youtube";
  /** "Spotify", "Apple Music", "YouTube" */
  name: string;
  src: string;
  /** player height in CSS pixels */
  height: number;
};

const SPOTIFY = /^\/(?:intl-[a-z-]+\/)?(track|album|playlist|episode)\/([A-Za-z0-9]{10,40})/;
const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

export function songEmbed(raw: string | undefined | null): SongEmbed | null {
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.toLowerCase().replace(/^www\./, "");

  if (host === "open.spotify.com") {
    const m = url.pathname.match(SPOTIFY);
    if (!m) return null;
    const [, kind, id] = m;
    return {
      provider: "spotify",
      name: "Spotify",
      src: `https://open.spotify.com/embed/${kind}/${id}`,
      height: kind === "track" || kind === "episode" ? 152 : 352,
    };
  }

  if (host === "music.apple.com") {
    // https://music.apple.com/ng/album/name/123?i=456 → embed.music.apple.com/…
    if (!/^\/[a-z]{2}\/(album|playlist|song)\//.test(url.pathname)) return null;
    const song = url.searchParams.has("i") || url.pathname.includes("/song/");
    return {
      provider: "apple",
      name: "Apple Music",
      src: `https://embed.music.apple.com${url.pathname}${url.search}`,
      height: song ? 175 : 450,
    };
  }

  let videoId: string | null = null;
  if (host === "youtu.be") videoId = url.pathname.slice(1).split("/")[0] ?? null;
  else if (host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com") {
    if (url.pathname === "/watch") videoId = url.searchParams.get("v");
    else {
      const m = url.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/);
      videoId = m?.[1] ?? null;
    }
  }
  if (videoId && YOUTUBE_ID.test(videoId)) {
    return {
      provider: "youtube",
      name: "YouTube",
      src: `https://www.youtube-nocookie.com/embed/${videoId}`,
      height: 220,
    };
  }
  return null;
}
