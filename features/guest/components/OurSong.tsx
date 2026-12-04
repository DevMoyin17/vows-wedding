"use client";

import { songEmbed } from "@/lib/invitation/song";
import { useInvitation } from "../context";

/**
 * "Our song": the couple's Spotify, Apple Music or YouTube link as that
 * service's own player. Loads only when scrolled near, and only on packages
 * with music.
 */
export function OurSong() {
  const { view } = useInvitation();
  const embed = view.features.music ? songEmbed(view.content.songLink) : null;
  if (!embed) return null;
  return (
    <figure className="our-song">
      <figcaption className="our-song__label">Our song</figcaption>
      <iframe
        className="our-song__player"
        title={`${view.couple.names}: our song on ${embed.name}`}
        src={embed.src}
        height={embed.height}
        loading="lazy"
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </figure>
  );
}
