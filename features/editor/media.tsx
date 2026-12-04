"use client";

/* eslint-disable @next/next/no-img-element -- thumbnails of the couple's own uploads */
import { useState, useTransition } from "react";
import { uploadPath } from "@/lib/editor/media";
import { browserClient, MEDIA_BUCKET } from "@/lib/supabase/browser";
import { songEmbed } from "@/lib/invitation/song";
import {
  registerMusic,
  registerPhoto,
  removeMusic,
  removePhoto,
  saveSongLink,
} from "./media-actions";
import { inputClass, SAVED_EVENT } from "./ui";

/**
 * Photos are resized in the browser (2000px on the long side, WebP) before
 * they are uploaded: phone photos are often 5–10 MB, and guests only ever
 * see them on a phone.
 */
async function compress(file: File): Promise<{ blob: Blob; width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", 0.84),
  );
  if (!blob) throw new Error("This browser could not prepare the photo.");
  return { blob, width, height };
}

async function upload(path: string, blob: Blob, contentType: string) {
  const { error } = await browserClient()
    .storage.from(MEDIA_BUCKET)
    .upload(path, blob, { contentType, upsert: false });
  if (error) throw new Error(error.message);
}

const button =
  "rounded-full border border-ink/15 bg-paper px-4 py-2 text-sm font-semibold text-ink transition hover:border-wine hover:text-wine disabled:cursor-wait disabled:opacity-60";

/** One photo slot (cover, countdown, a chapter): shows the photo, replaces or removes it. */
export function PhotoSlot({
  id,
  role,
  label,
  hint,
  current,
}: {
  id: string;
  role: string;
  label: string;
  hint?: string;
  current?: { key: string; src: string };
}) {
  const [busy, startBusy] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const choose = (file: File | undefined) => {
    if (!file) return;
    setError(null);
    startBusy(async () => {
      try {
        const { blob, width, height } = await compress(file);
        const path = uploadPath(id, "webp");
        await upload(path, blob, "image/webp");
        const result = await registerPhoto(id, role, {
          path,
          mime: "image/webp",
          bytes: blob.size,
          width,
          height,
        });
        if (!result.ok) setError(result.error);
        else window.dispatchEvent(new CustomEvent(SAVED_EVENT));
      } catch (e) {
        console.error(e);
        setError("That photo couldn't be uploaded. Please try another.");
      }
    });
  };

  return (
    <div className="flex items-center gap-5 rounded-2xl border border-ink/10 bg-paper p-4">
      <div className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-xl bg-blush/40 text-xs text-muted">
        {current ? <img src={current.src} alt="" className="size-full object-cover" /> : "No photo"}
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-medium text-ink">{label}</p>
        {hint && <p className="text-sm text-muted">{hint}</p>}
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <label className={`${button} cursor-pointer`}>
            {busy ? "Uploading…" : current ? "Replace" : "Upload a photo"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/heic"
              className="sr-only"
              disabled={busy}
              onChange={(e) => choose(e.target.files?.[0])}
            />
          </label>
          {current && !busy && (
            <button
              type="button"
              className="text-sm text-muted underline underline-offset-4 hover:text-wine"
              onClick={() =>
                startBusy(async () => {
                  const r = await removePhoto(id, current.key);
                  if (!r.ok) setError(r.error);
                  else window.dispatchEvent(new CustomEvent(SAVED_EVENT));
                })
              }
            >
              Remove
            </button>
          )}
        </div>
        {error && <p className="mt-2 text-sm text-wine-dark">{error}</p>}
      </div>
    </div>
  );
}

/** The gallery: a grid of photos, add many at once, remove any. */
export function GalleryEditor({
  id,
  photos,
  limit,
}: {
  id: string;
  photos: { key: string; src: string }[];
  limit: number;
}) {
  const [busy, startBusy] = useTransition();
  const [progress, setProgress] = useState("");
  const [error, setError] = useState<string | null>(null);
  const room = limit - photos.length;

  const add = (files: FileList | null) => {
    if (!files?.length) return;
    setError(null);
    const list = [...files].slice(0, room);
    startBusy(async () => {
      for (const [i, file] of list.entries()) {
        setProgress(`Uploading ${i + 1} of ${list.length}…`);
        try {
          const { blob, width, height } = await compress(file);
          const path = uploadPath(id, "webp");
          await upload(path, blob, "image/webp");
          const r = await registerPhoto(id, "gallery", {
            path,
            mime: "image/webp",
            bytes: blob.size,
            width,
            height,
          });
          if (!r.ok) {
            setError(r.error);
            break;
          }
        } catch (e) {
          console.error(e);
          setError(`"${file.name}" couldn't be uploaded.`);
        }
      }
      setProgress("");
      window.dispatchEvent(new CustomEvent(SAVED_EVENT));
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          {Number.isFinite(limit)
            ? `${photos.length} of ${limit} photos`
            : `${photos.length} photo${photos.length === 1 ? "" : "s"}, no limit`}
        </p>
        {room > 0 && (
          <label className={`${button} cursor-pointer`}>
            {busy ? progress || "Uploading…" : "+ Add photos"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/heic"
              multiple
              className="sr-only"
              disabled={busy}
              onChange={(e) => add(e.target.files)}
            />
          </label>
        )}
      </div>
      {error && <p className="text-sm text-wine-dark">{error}</p>}
      {photos.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-ink/20 bg-paper p-8 text-center text-sm text-muted">
          Your favourite photographs, shown in a full-screen gallery.
        </p>
      ) : (
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {photos.map((p) => (
            <li
              key={p.key}
              className="group relative aspect-square overflow-hidden rounded-xl bg-blush/30"
            >
              <img src={p.src} alt="" className="size-full object-cover" />
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  startBusy(async () => {
                    const r = await removePhoto(id, p.key);
                    if (!r.ok) setError(r.error);
                    else window.dispatchEvent(new CustomEvent(SAVED_EVENT));
                  })
                }
                className="absolute top-1.5 right-1.5 rounded-full bg-ink/70 px-2 py-0.5 text-xs text-paper opacity-0 transition group-hover:opacity-100 focus:opacity-100"
                aria-label="Remove this photo"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** The background song (Signature and Luxe). */
export function MusicEditor({
  id,
  current,
}: {
  id: string;
  current?: { label: string; src: string };
}) {
  const [busy, startBusy] = useTransition();
  const [label, setLabel] = useState(current?.label ?? "");
  const [error, setError] = useState<string | null>(null);

  const choose = (file: File | undefined) => {
    if (!file) return;
    setError(null);
    const type = file.type || (file.name.endsWith(".m4a") ? "audio/mp4" : "audio/mpeg");
    startBusy(async () => {
      try {
        const ext = type === "audio/mpeg" ? "mp3" : "m4a";
        const path = uploadPath(id, ext);
        await upload(path, file, type);
        const r = await registerMusic(id, label || file.name.replace(/\.[^.]+$/, ""), {
          path,
          mime: type,
          bytes: file.size,
        });
        if (!r.ok) setError(r.error);
        else window.dispatchEvent(new CustomEvent(SAVED_EVENT));
      } catch (e) {
        console.error(e);
        setError("That song couldn't be uploaded. Use an MP3 or M4A file under 12 MB.");
      }
    });
  };

  return (
    <div className="space-y-5 rounded-2xl border border-ink/10 bg-paper p-5">
      <div>
        <label htmlFor="song-title" className="block text-sm font-medium text-ink">
          Song title
        </label>
        <input
          id="song-title"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          maxLength={40}
          placeholder="Our song"
          className="mt-1.5 block w-full rounded-xl border border-ink/15 bg-cream px-4 py-3 text-base text-ink outline-none focus:border-wine focus:ring-4 focus:ring-wine/10"
        />
      </div>
      {current && <audio controls src={current.src} className="w-full" />}
      <div className="flex flex-wrap items-center gap-3">
        <label className={`${button} cursor-pointer`}>
          {busy ? "Uploading…" : current ? "Replace the song" : "Upload a song"}
          <input
            type="file"
            accept="audio/mpeg,audio/mp4,audio/aac,.mp3,.m4a"
            className="sr-only"
            disabled={busy}
            onChange={(e) => choose(e.target.files?.[0])}
          />
        </label>
        {current && !busy && (
          <button
            type="button"
            className="text-sm text-muted underline underline-offset-4 hover:text-wine"
            onClick={() =>
              startBusy(async () => {
                const r = await removeMusic(id);
                if (!r.ok) setError(r.error);
                else window.dispatchEvent(new CustomEvent(SAVED_EVENT));
              })
            }
          >
            Remove
          </button>
        )}
      </div>
      <p className="text-sm text-muted">
        MP3 or M4A, up to 12 MB. Please only use music you have the right to share.
      </p>
      {error && <p className="text-sm text-wine-dark">{error}</p>}
    </div>
  );
}

/**
 * "Our song" from Spotify, Apple Music or YouTube: paste the song's share link
 * and guests get that service's player near the end of the invitation. An
 * uploaded song (above) is what plays when guests open the invitation.
 */
export function SongLinkEditor({ id, current }: { id: string; current?: string }) {
  const [link, setLink] = useState(current ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, startBusy] = useTransition();
  const embed = songEmbed(link);

  const save = (value: string) => {
    setError(null);
    setSaved(false);
    startBusy(async () => {
      const r = await saveSongLink(id, value);
      if (!r.ok) setError(r.error);
      else {
        setSaved(true);
        window.dispatchEvent(new CustomEvent(SAVED_EVENT));
      }
    });
  };

  return (
    <div className="space-y-4 rounded-2xl border border-ink/10 bg-paper p-5">
      <div>
        <label htmlFor="song-link" className="block text-sm font-medium text-ink">
          Song link (optional)
        </label>
        <p className="mt-1 text-sm text-muted">
          Found your song on Spotify, Apple Music or YouTube? Tap Share, then Copy link, and paste
          it here. Guests get a player for it near the end of your invitation.
        </p>
      </div>
      <input
        id="song-link"
        type="url"
        inputMode="url"
        value={link}
        onChange={(e) => {
          setLink(e.target.value);
          setSaved(false);
        }}
        placeholder="https://open.spotify.com/track/…"
        className={inputClass}
      />
      {link && !embed && (
        <p className="text-sm text-muted">
          This doesn&apos;t look like a Spotify, Apple Music or YouTube song link yet.
        </p>
      )}
      {embed && (
        <iframe
          title={`Preview of your song on ${embed.name}`}
          src={embed.src}
          height={embed.height}
          loading="lazy"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          className="w-full rounded-xl border-0"
        />
      )}
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          disabled={busy || (!!link && !embed)}
          onClick={() => save(link)}
          className="rounded-full bg-wine px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50"
        >
          {busy ? "Saving…" : "Save song link"}
        </button>
        {current && (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setLink("");
              save("");
            }}
            className="text-sm text-wine-dark underline underline-offset-4"
          >
            Remove link
          </button>
        )}
        {saved && <span className="text-sm text-muted">Saved.</span>}
      </div>
      {error && (
        <p role="alert" className="text-sm text-wine-dark">
          {error}
        </p>
      )}
    </div>
  );
}
