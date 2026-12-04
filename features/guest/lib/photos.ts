import type { InvitationContent, Photo } from "@/lib/invitation/schema";

/**
 * The save-the-date portrait: the couple's chosen photo, but never the hero
 * portrait again (the countdown follows the couple's card, and the same
 * picture twice in a row looks like a mistake). Falls back to any other photo
 * of the couple. With only the hero to show, no photo: the countdown keeps
 * its own deep colour rather than repeat the picture above it.
 */
export function saveTheDatePhoto(content: InvitationContent): Photo | undefined {
  const { photos, heroPhoto, saveTheDatePhoto: key } = content;
  const hero = heroPhoto ? photos[heroPhoto] : undefined;
  const differs = (p: Photo | undefined): p is Photo => !!p && (!hero || p.src !== hero.src);

  const chosen = key ? photos[key] : undefined;
  if (differs(chosen)) return chosen;
  const other = [
    ...content.gallery.map((g) => photos[g.photo]),
    ...(content.story?.chapters ?? []).map((c) => (c.photo ? photos[c.photo] : undefined)),
    ...Object.values(photos),
  ].find(differs);
  if (other) return other;
  return hero ? undefined : chosen;
}
