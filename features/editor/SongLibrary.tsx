"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { audiusStreamUrl, type LibraryTrack } from "@/lib/music/audius";
import { chooseLibrarySong, searchSongs } from "./media-actions";
import { inputClass, SAVED_EVENT } from "./ui";
import { toast } from "@/features/toast/toast";

const SONG_IDEAS = [
  "Afrobeat love",
  "Wedding",
  "Romantic",
  "Highlife",
  "Love songs",
  "Acoustic love",
  "Gospel wedding",
  "Instrumental piano",
];

const minutes = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/**
 * The song library: search Audius, listen to a preview, and pick a song. The
 * pick plays when guests open the invitation, with the artist credited.
 */
export function SongLibrary({
  id,
  current,
}: {
  id: string;
  /** the library song in use, if the music came from the library */
  current?: { title: string; artist: string; url: string };
}) {
  const [query, setQuery] = useState("");
  const [shownFor, setShownFor] = useState("");
  const [tracks, setTracks] = useState<LibraryTrack[] | null>(null);
  const setError = (message: string | null) => {
    if (message) toast(message, "error");
  };
  const [playing, setPlaying] = useState<string | null>(null);
  const [choosing, setChoosing] = useState<string | null>(null);
  const [searching, startSearch] = useTransition();
  const [, startChoose] = useTransition();
  const audio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => () => audio.current?.pause(), []);

  const search = (q: string) => {
    const term = q.trim();
    if (!term) return;
    setQuery(term);
    setError(null);
    startSearch(async () => {
      const r = await searchSongs(id, term);
      if (!r.ok) {
        setError(r.error);
        return;
      }
      setTracks(r.tracks);
      setShownFor(term);
    });
  };

  const stop = () => {
    audio.current?.pause();
    setPlaying(null);
  };

  const preview = (t: LibraryTrack) => {
    if (playing === t.id) return stop();
    audio.current?.pause();
    const el = new Audio(audiusStreamUrl(t.id));
    el.addEventListener("ended", () => setPlaying(null));
    void el.play().catch(() => setPlaying(null));
    audio.current = el;
    setPlaying(t.id);
  };

  const choose = (t: LibraryTrack) => {
    setError(null);
    setChoosing(t.id);
    startChoose(async () => {
      const r = await chooseLibrarySong(id, t.id);
      setChoosing(null);
      if (!r.ok) setError(r.error);
      else {
        stop();
        toast(`“${t.title}” will play on your invitation`, "success");
        window.dispatchEvent(new CustomEvent(SAVED_EVENT));
      }
    });
  };

  return (
    <div className="space-y-4 rounded-2xl border border-ink/10 bg-paper p-5">
      <div>
        <p className="text-sm font-medium text-ink">Choose from the song library</p>
        <p className="mt-1 text-sm text-muted">
          Search songs by independent artists, free to use on your invitation. Your pick plays when
          guests open the invitation, with the artist credited.
        </p>
      </div>
      {current && (
        <p className="rounded-xl bg-cream px-4 py-3 text-sm text-ink">
          Playing now: <strong className="font-medium">{current.title}</strong> by{" "}
          <a href={current.url} target="_blank" rel="noreferrer" className="underline">
            {current.artist}
          </a>
        </p>
      )}
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          search(query);
        }}
        className="flex gap-2"
      >
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search: afrobeat love, wedding, an artist…"
          aria-label="Search the song library"
          className={inputClass}
        />
        <button
          type="submit"
          disabled={searching || !query.trim()}
          className="shrink-0 rounded-full bg-wine px-5 text-sm font-medium text-white disabled:opacity-50"
        >
          {searching ? "Searching…" : "Search"}
        </button>
      </form>
      <div className="flex flex-wrap gap-2">
        {SONG_IDEAS.map((idea) => (
          <button
            key={idea}
            type="button"
            onClick={() => search(idea)}
            className={`rounded-full border px-3 py-1.5 text-sm transition ${
              shownFor === idea
                ? "border-wine bg-wine/10 text-wine-dark"
                : "border-ink/15 text-ink hover:border-ink/30"
            }`}
          >
            {idea}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {tracks &&
          (tracks.length === 0 ? (
            <p className="text-sm text-muted">
              No songs found for &ldquo;{shownFor}&rdquo;. Try other words.
            </p>
          ) : (
            <ul className="max-h-[28rem] divide-y divide-ink/10 overflow-y-auto rounded-xl border border-ink/10">
              {tracks.map((t) => (
                <li key={t.id} className="flex items-center gap-3 p-3">
                  <button
                    type="button"
                    onClick={() => preview(t)}
                    aria-label={`${playing === t.id ? "Stop" : "Listen to"} ${t.title} by ${t.artist}`}
                    className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-blush/40"
                  >
                    {t.artwork && (
                      // eslint-disable-next-line @next/next/no-img-element -- artwork comes from many Audius hosts
                      <img src={t.artwork} alt="" className="size-full object-cover" />
                    )}
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 grid place-items-center bg-black/35 text-sm text-white"
                    >
                      {playing === t.id ? "■" : "▶"}
                    </span>
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{t.title}</p>
                    <p className="truncate text-sm text-muted">
                      {t.artist}
                      {t.duration ? ` · ${minutes(t.duration)}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={choosing !== null}
                    onClick={() => choose(t)}
                    className="shrink-0 rounded-full border border-wine px-4 py-1.5 text-sm font-medium text-wine-dark transition hover:bg-wine hover:text-white disabled:opacity-50"
                  >
                    {choosing === t.id ? "Saving…" : "Use this song"}
                  </button>
                </li>
              ))}
            </ul>
          ))}
      </div>
      <p className="text-xs text-muted">
        Songs from{" "}
        <a href="https://audius.co" target="_blank" rel="noreferrer" className="underline">
          Audius
        </a>
        , an open music network where artists share their music for free streaming.
      </p>
    </div>
  );
}
