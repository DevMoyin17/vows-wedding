/* eslint-disable @next/next/no-img-element -- a tiny static SVG divider; next/image does not optimise SVG */

/** Pearl divider — the exact SVG used in Figma (81 × 9). */
export function PearlDivider({
  className = "",
  scale = 1,
}: {
  className?: string;
  scale?: number;
}) {
  const width = Math.round(81 * scale);
  const height = Math.round(9 * scale);
  return (
    <img
      src="/assets/heirloom/pearl-divider.svg"
      alt=""
      aria-hidden="true"
      className={`pearls${className ? ` ${className}` : ""}`}
      width={width}
      height={height}
      style={{ width, height }}
      draggable={false}
    />
  );
}
