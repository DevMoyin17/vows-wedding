"use client";

import { useInvitation } from "../context";

/**
 * A wax seal pressed with the couple's own initials, drawn in CSS so every
 * invitation gets its monogram (the old seal was a render with "SJ" baked in).
 * It is modelled like the 3D opening's seal: an uneven puddle of wax with a
 * rounded, lit edge, a disc pressed into it, the initials raised from the
 * disc, and a soft shadow under it all. Its colours come from the template:
 * --seal-light, --seal-dark, --seal-ink.
 */
export function WaxSeal({
  size = 64,
  className = "",
  alt = "",
}: {
  size?: number;
  className?: string;
  alt?: string;
}) {
  const { view } = useInvitation();
  const [a = "", b = ""] = view.couple.initials;
  return (
    <span
      className={`wax-seal${className ? ` ${className}` : ""}`}
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
      style={{ width: size, height: size, fontSize: size * 0.34 }}
    >
      <span className="wax-seal__wax" />
      <span className="wax-seal__rim" />
      <span className="wax-seal__mono">
        {a}
        <span className="wax-seal__b">{b}</span>
      </span>
      <span className="wax-seal__gloss" />
    </span>
  );
}
