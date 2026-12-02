import { featuresFor } from "@/lib/invitation/packages";
import type { PackageSlug } from "@/lib/invitation/schema";

/**
 * Photos and songs couples upload (self-serve step 5). Files go to the
 * `invitation-media` bucket under <invitation id>/; the draft refers to a
 * photo by a key in `photos` and uses that key wherever the photo appears.
 */

/** Where a photo is used. */
export type PhotoRole = "hero" | "saveTheDate" | "gallery" | `story:${number}`;

/** Gallery photos per package: Signature 4, Luxe unlimited (Infinity; the schema keeps a technical ceiling). */
export const GALLERY_LIMIT: Record<PackageSlug, number> = {
  essential: 0,
  signature: 4,
  luxe: Number.POSITIVE_INFINITY,
};
export const PHOTO_MAX_BYTES = 8 * 1024 * 1024;
export const AUDIO_MAX_BYTES = 12 * 1024 * 1024;
export const PHOTO_TYPES = ["image/webp", "image/jpeg", "image/png"];
export const AUDIO_TYPES = ["audio/mpeg", "audio/mp4", "audio/aac"];

type Draft = Record<string, unknown>;
const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

export function isPhotoRole(value: string): value is PhotoRole {
  return (
    value === "hero" ||
    value === "saveTheDate" ||
    value === "gallery" ||
    /^story:\d{1,2}$/.test(value)
  );
}

/** Can this package put a photo in this role? */
export function roleAllowed(role: PhotoRole, pkg: PackageSlug): boolean {
  const f = featuresFor(pkg);
  if (role === "gallery") return f.gallery;
  if (role.startsWith("story:")) return f.story;
  return true;
}

/** A fresh key for `photos`, matching the content schema (camelCase word). */
export function newPhotoKey(): string {
  const alphabet = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let key = "p";
  for (let i = 0; i < 10; i++) key += alphabet[Math.floor(Math.random() * alphabet.length)];
  return key;
}

/** The storage path for a new upload: <invitation>/<random>.<ext>. */
export function uploadPath(invitationId: string, ext: string): string {
  return `${invitationId}/${crypto.randomUUID()}.${ext}`;
}

export function galleryCount(draft: Draft): number {
  return arr(draft.gallery).length;
}

/** The draft with a new photo placed in its role (replacing whatever was there). */
export function placePhoto(
  draft: Draft,
  key: string,
  photo: { src: string; alt?: string },
  role: PhotoRole,
): Draft {
  const next: Draft = { ...draft, photos: { ...obj(draft.photos), [key]: photo } };
  if (role === "hero") next.heroPhoto = key;
  else if (role === "saveTheDate") next.saveTheDatePhoto = key;
  else if (role === "gallery") next.gallery = [...arr(draft.gallery), { photo: key }];
  else {
    const index = Number(role.slice("story:".length));
    const story = obj(draft.story);
    const chapters = arr(story.chapters).map((c) => ({ ...obj(c) }));
    if (chapters[index]) {
      chapters[index] = { ...chapters[index], photo: key };
      next.story = { ...story, chapters };
    }
  }
  return pruneUnused(next);
}

/** The draft without a photo, wherever it was used. */
export function removePhoto(draft: Draft, key: string): Draft {
  const next: Draft = { ...draft };
  if (next.heroPhoto === key) delete next.heroPhoto;
  if (next.saveTheDatePhoto === key) delete next.saveTheDatePhoto;
  next.gallery = arr(draft.gallery).filter((g) => obj(g).photo !== key);
  const story = obj(draft.story);
  if (Array.isArray(story.chapters)) {
    next.story = {
      ...story,
      chapters: story.chapters.map((c) => {
        const chapter = { ...obj(c) };
        if (chapter.photo === key) delete chapter.photo;
        return chapter;
      }),
    };
  }
  return pruneUnused(next);
}

/** Keys used anywhere in the draft. */
export function usedKeys(draft: Draft): Set<string> {
  const used = new Set<string>();
  for (const k of [draft.heroPhoto, draft.saveTheDatePhoto]) if (typeof k === "string") used.add(k);
  for (const g of arr(draft.gallery))
    if (typeof obj(g).photo === "string") used.add(obj(g).photo as string);
  for (const c of arr(obj(draft.story).chapters))
    if (typeof obj(c).photo === "string") used.add(obj(c).photo as string);
  return used;
}

/** Drop entries in `photos` nothing refers to any more. */
export function pruneUnused(draft: Draft): Draft {
  const used = usedKeys(draft);
  const photos = Object.fromEntries(Object.entries(obj(draft.photos)).filter(([k]) => used.has(k)));
  return { ...draft, photos };
}

/** Photo keys no longer in the draft, so their files can be deleted. */
export function droppedKeys(before: Draft, after: Draft): string[] {
  const kept = new Set(Object.keys(obj(after.photos)));
  return Object.keys(obj(before.photos)).filter((k) => !kept.has(k));
}
