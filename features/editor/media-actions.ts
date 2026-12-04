"use server";

import { refresh } from "next/cache";
import { getEditableInvitation } from "@/lib/editor/load";
import {
  AUDIO_MAX_BYTES,
  AUDIO_TYPES,
  droppedKeys,
  GALLERY_LIMIT,
  galleryCount,
  isPhotoRole,
  newPhotoKey,
  PHOTO_MAX_BYTES,
  PHOTO_TYPES,
  placePhoto,
  removePhoto as dropPhoto,
  roleAllowed,
} from "@/lib/editor/media";
import { featuresFor } from "@/lib/invitation/packages";
import { songEmbed } from "@/lib/invitation/song";
import {
  audiusStreamUrl,
  libraryTrack,
  searchLibrary,
  type LibraryTrack,
} from "@/lib/music/audius";
import { sessionClient } from "@/lib/supabase/session";

const BUCKET = "invitation-media";

export type MediaResult = { ok: true } | { ok: false; error: string };

type Upload = { path: string; mime: string; bytes: number; width?: number; height?: number };

function publicUrl(path: string) {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${path
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;
}

/** The storage paths of photos that are no longer used, from their public URLs. */
function pathsOf(photos: Record<string, unknown>, keys: string[], id: string): string[] {
  const prefix = `/storage/v1/object/public/${BUCKET}/`;
  return keys
    .map((k) => (photos[k] as { src?: string } | undefined)?.src ?? "")
    .map((src) => {
      const at = src.indexOf(prefix);
      return at < 0 ? "" : decodeURIComponent(src.slice(at + prefix.length));
    })
    .filter((p) => p.startsWith(`${id}/`));
}

async function deleteFiles(id: string, paths: string[]) {
  if (paths.length === 0) return;
  const supabase = await sessionClient();
  await supabase.storage.from(BUCKET).remove(paths);
  await supabase.from("media").delete().eq("invitation_id", id).in("path", paths);
}

/**
 * Called after the browser has uploaded a photo to <invitation>/…: records it
 * and puts it in the draft where the couple chose (cover, countdown,
 * gallery, a story chapter). A photo it replaces is deleted.
 */
export async function registerPhoto(
  id: string,
  role: string,
  upload: Upload,
): Promise<MediaResult> {
  const inv = await getEditableInvitation(id);
  if (!inv) return { ok: false, error: "We couldn't find this invitation." };
  if (!isPhotoRole(role)) return { ok: false, error: "Unknown place for a photo." };
  if (!roleAllowed(role, inv.package)) {
    return { ok: false, error: "This is part of a higher package." };
  }
  if (!upload.path.startsWith(`${inv.id}/`) || upload.path.includes("..")) {
    return { ok: false, error: "That upload doesn't belong to this invitation." };
  }
  if (!PHOTO_TYPES.includes(upload.mime) || upload.bytes > PHOTO_MAX_BYTES) {
    return { ok: false, error: "Use a JPEG, PNG or WebP photo under 8 MB." };
  }
  if (role === "gallery" && galleryCount(inv.draft) >= GALLERY_LIMIT[inv.package]) {
    return { ok: false, error: `Your gallery holds up to ${GALLERY_LIMIT[inv.package]} photos.` };
  }

  const supabase = await sessionClient();
  const { error: mediaError } = await supabase.from("media").insert({
    invitation_id: inv.id,
    owner_id: (await supabase.auth.getUser()).data.user?.id ?? "",
    kind: "photo",
    path: upload.path,
    mime: upload.mime,
    bytes: upload.bytes,
    width: upload.width ?? null,
    height: upload.height ?? null,
  });
  if (mediaError) {
    console.error("Recording a photo failed:", mediaError.message);
    return { ok: false, error: "We couldn't save that photo. Please try again." };
  }

  const next = placePhoto(inv.draft, newPhotoKey(), { src: publicUrl(upload.path) }, role);
  const { error } = await supabase
    .from("invitations")
    .update({ draft_content: next as never })
    .eq("id", inv.id);
  if (error) {
    console.error("Placing a photo failed:", error.message);
    return { ok: false, error: "We couldn't save that photo. Please try again." };
  }

  // a cover or countdown photo replaced by a new one is no longer needed
  const before = (inv.draft.photos ?? {}) as Record<string, unknown>;
  const gone = droppedKeys(inv.draft, next);
  // only delete files the live invitation doesn't show (it keeps its own copy of the content)
  if (inv.status === "draft") await deleteFiles(inv.id, pathsOf(before, gone, inv.id));

  refresh();
  return { ok: true };
}

/** Take a photo out of the draft (and delete its file while nothing live uses it). */
export async function removePhoto(id: string, key: string): Promise<MediaResult> {
  const inv = await getEditableInvitation(id);
  if (!inv) return { ok: false, error: "We couldn't find this invitation." };
  const next = dropPhoto(inv.draft, key);
  const supabase = await sessionClient();
  const { error } = await supabase
    .from("invitations")
    .update({ draft_content: next as never })
    .eq("id", inv.id);
  if (error) return { ok: false, error: "We couldn't remove that photo. Please try again." };
  if (inv.status === "draft") {
    const before = (inv.draft.photos ?? {}) as Record<string, unknown>;
    await deleteFiles(inv.id, pathsOf(before, droppedKeys(inv.draft, next), inv.id));
  }
  refresh();
  return { ok: true };
}

/** Called after the browser has uploaded a song: it plays in the background (Signature and Luxe). */
export async function registerMusic(
  id: string,
  label: string,
  upload: Upload,
): Promise<MediaResult> {
  const inv = await getEditableInvitation(id);
  if (!inv) return { ok: false, error: "We couldn't find this invitation." };
  if (!featuresFor(inv.package).music) return { ok: false, error: "Music is part of Signature." };
  if (!upload.path.startsWith(`${inv.id}/`) || upload.path.includes("..")) {
    return { ok: false, error: "That upload doesn't belong to this invitation." };
  }
  if (!AUDIO_TYPES.includes(upload.mime) || upload.bytes > AUDIO_MAX_BYTES) {
    return { ok: false, error: "Use an MP3 or M4A file under 12 MB." };
  }
  const title = label.trim().slice(0, 40) || "Our song";

  const supabase = await sessionClient();
  await supabase.from("media").insert({
    invitation_id: inv.id,
    owner_id: (await supabase.auth.getUser()).data.user?.id ?? "",
    kind: "audio",
    path: upload.path,
    mime: upload.mime,
    bytes: upload.bytes,
  });
  const previous = (inv.draft.music as { src?: string } | undefined)?.src;
  const { error } = await supabase
    .from("invitations")
    .update({
      draft_content: {
        ...inv.draft,
        music: { label: title, src: publicUrl(upload.path) },
      } as never,
    })
    .eq("id", inv.id);
  if (error) return { ok: false, error: "We couldn't save that song. Please try again." };
  if (previous && inv.status === "draft") {
    await deleteFiles(inv.id, pathsOf({ old: { src: previous } }, ["old"], inv.id));
  }
  refresh();
  return { ok: true };
}

export async function removeMusic(id: string): Promise<MediaResult> {
  const inv = await getEditableInvitation(id);
  if (!inv) return { ok: false, error: "We couldn't find this invitation." };
  const previous = (inv.draft.music as { src?: string } | undefined)?.src;
  const next = { ...inv.draft };
  delete next.music;
  const supabase = await sessionClient();
  const { error } = await supabase
    .from("invitations")
    .update({ draft_content: next as never })
    .eq("id", inv.id);
  if (error) return { ok: false, error: "We couldn't remove the song. Please try again." };
  if (previous && inv.status === "draft") {
    await deleteFiles(inv.id, pathsOf({ old: { src: previous } }, ["old"], inv.id));
  }
  refresh();
  return { ok: true };
}

/**
 * A Spotify, Apple Music or YouTube link for "Our song": guests get that
 * service's own player. An empty link removes it.
 */
export async function saveSongLink(id: string, link: string): Promise<MediaResult> {
  const inv = await getEditableInvitation(id);
  if (!inv) return { ok: false, error: "We couldn't find this invitation." };
  if (!featuresFor(inv.package).music) return { ok: false, error: "Music is part of Signature." };
  const trimmed = link.trim();
  if (trimmed && !songEmbed(trimmed)) {
    return {
      ok: false,
      error: "Paste a song link from Spotify, Apple Music or YouTube (use Share, then Copy link).",
    };
  }
  const draft = { ...inv.draft };
  if (trimmed) draft.songLink = trimmed;
  else delete draft.songLink;

  const supabase = await sessionClient();
  const { error } = await supabase
    .from("invitations")
    .update({ draft_content: draft as never })
    .eq("id", inv.id);
  if (error) {
    console.error("Saving the song link failed:", error.code, error.message);
    return { ok: false, error: "We couldn't save. Please try again." };
  }
  refresh();
  return { ok: true };
}

/** Search the song library (Audius) for the music editor. */
export async function searchSongs(
  id: string,
  query: string,
): Promise<{ ok: true; tracks: LibraryTrack[] } | { ok: false; error: string }> {
  const inv = await getEditableInvitation(id);
  if (!inv) return { ok: false, error: "We couldn't find this invitation." };
  if (!featuresFor(inv.package).music) return { ok: false, error: "Music is part of Signature." };
  try {
    return { ok: true, tracks: await searchLibrary(query) };
  } catch (e) {
    console.error("Song search failed:", e instanceof Error ? e.message : e);
    return { ok: false, error: "The song library isn't answering right now. Try again shortly." };
  }
}

/**
 * Use a library song as the invitation's music: it plays when guests open the
 * invitation, like an uploaded song, with the artist credited.
 */
export async function chooseLibrarySong(id: string, trackId: string): Promise<MediaResult> {
  const inv = await getEditableInvitation(id);
  if (!inv) return { ok: false, error: "We couldn't find this invitation." };
  if (!featuresFor(inv.package).music) return { ok: false, error: "Music is part of Signature." };
  let track: LibraryTrack | null;
  try {
    track = await libraryTrack(trackId);
  } catch {
    return { ok: false, error: "The song library isn't answering right now. Try again shortly." };
  }
  if (!track) return { ok: false, error: "That song is no longer available. Pick another." };

  const previous = (inv.draft.music as { src?: string } | undefined)?.src;
  const supabase = await sessionClient();
  const { error } = await supabase
    .from("invitations")
    .update({
      draft_content: {
        ...inv.draft,
        music: {
          label: track.title.slice(0, 40),
          src: audiusStreamUrl(track.id),
          credit: { artist: track.artist.slice(0, 80), url: track.url, source: "Audius" },
        },
      } as never,
    })
    .eq("id", inv.id);
  if (error) return { ok: false, error: "We couldn't save that song. Please try again." };
  // an uploaded song it replaces is no longer needed
  if (previous && inv.status === "draft") {
    await deleteFiles(inv.id, pathsOf({ old: { src: previous } }, ["old"], inv.id));
  }
  refresh();
  return { ok: true };
}
