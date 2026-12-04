/**
 * The song library: Audius (https://audius.co), an open music network where
 * independent artists publish tracks for free streaming. Its public API needs
 * no key; `app_name` identifies us. Only tracks that anyone may stream are
 * offered (no gated or unlisted tracks), and every pick keeps the artist's
 * credit, which guests see while it plays.
 *
 * Server-only: searches run in a server action so the browser never depends
 * on the API's availability for anything but playback.
 */
const API = "https://api.audius.co/v1";
const APP_NAME = "VOWS";

export type LibraryTrack = {
  id: string;
  title: string;
  artist: string;
  /** seconds */
  duration: number;
  artwork: string | null;
  /** the track's page on Audius, for the credit */
  url: string;
  genre: string | null;
};

type RawTrack = {
  id?: string;
  title?: string;
  duration?: number;
  genre?: string | null;
  permalink?: string;
  is_streamable?: boolean;
  is_stream_gated?: boolean;
  is_unlisted?: boolean;
  is_delete?: boolean;
  is_available?: boolean;
  stream_conditions?: unknown;
  access?: { stream?: boolean };
  artwork?: Record<string, string> | null;
  user?: { name?: string; handle?: string; is_deactivated?: boolean };
};

const TRACK_ID = /^[A-Za-z0-9]{3,16}$/;
/** fan edits of other people's songs: left out, they are rarely the uploader's to share */
const DERIVATIVE = /\b(edit|remix|bootleg|mash-?up|flip|re-?work|sped up|slowed)\b/i;

/** The address our player streams from: Audius redirects it to the audio file. */
export function audiusStreamUrl(id: string): string {
  return `${API}/tracks/${encodeURIComponent(id)}/stream?app_name=${APP_NAME}`;
}

/** Is this one of our Audius stream addresses (and which track)? */
export function audiusTrackId(src: string | undefined): string | null {
  const m = src?.match(/^https:\/\/api\.audius\.co\/v1\/tracks\/([A-Za-z0-9]+)\/stream/);
  return m?.[1] ?? null;
}

function usable(t: RawTrack): t is RawTrack & { id: string; title: string } {
  return (
    !!t.id &&
    TRACK_ID.test(t.id) &&
    !!t.title &&
    !DERIVATIVE.test(t.title) &&
    t.is_streamable !== false &&
    !t.is_stream_gated &&
    !t.stream_conditions &&
    t.access?.stream !== false &&
    !t.is_unlisted &&
    !t.is_delete &&
    t.is_available !== false &&
    !t.user?.is_deactivated
  );
}

function shape(t: RawTrack & { id: string; title: string }): LibraryTrack {
  return {
    id: t.id,
    title: t.title.trim(),
    artist: t.user?.name?.trim() || t.user?.handle || "Unknown artist",
    duration: Math.round(t.duration ?? 0),
    artwork: t.artwork?.["150x150"] ?? null,
    url: `https://audius.co${t.permalink ?? ""}`,
    genre: t.genre ?? null,
  };
}

async function get(path: string, params: Record<string, string>): Promise<unknown> {
  const q = new URLSearchParams({ ...params, app_name: APP_NAME });
  const res = await fetch(`${API}${path}?${q}`, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(8000),
    next: { revalidate: 3600 },
  });
  if (!res.ok) throw new Error(`Audius ${res.status}`);
  return ((await res.json()) as { data?: unknown }).data;
}

/** Tracks for a search, streamable by anyone, songs of at least a minute. */
export async function searchLibrary(query: string, limit = 24): Promise<LibraryTrack[]> {
  const q = query.trim().slice(0, 80);
  if (!q) return [];
  const data = await get("/tracks/search", { query: q, limit: String(Math.min(limit * 2, 50)) });
  return (Array.isArray(data) ? (data as RawTrack[]) : [])
    .filter(usable)
    .filter((t) => (t.duration ?? 0) >= 60)
    .slice(0, limit)
    .map(shape);
}

/** One track, checked again before a couple's choice is saved. */
export async function libraryTrack(id: string): Promise<LibraryTrack | null> {
  if (!TRACK_ID.test(id)) return null;
  const data = (await get(`/tracks/${encodeURIComponent(id)}`, {})) as RawTrack | null;
  return data && usable(data) ? shape(data) : null;
}
