/**
 * A fine gold leaf sprig, drawn as line art. Purely decorative.
 *
 * Templates opt in: base.css hides `.flourish`, and a template's stylesheet
 * shows and positions it (e.g. the corners of a card). `corner` only sets a
 * modifier class; the template decides where each corner sits.
 */
const LEAVES: { x: number; y: number; a: number; s: number }[] = [
  { x: 30, y: 92, a: -135, s: 0.9 },
  { x: 38, y: 82, a: -20, s: 1 },
  { x: 50, y: 70, a: -150, s: 1.05 },
  { x: 60, y: 59, a: -35, s: 1.1 },
  { x: 72, y: 47, a: -160, s: 1 },
  { x: 82, y: 36, a: -45, s: 0.95 },
  { x: 93, y: 25, a: -170, s: 0.8 },
  { x: 101, y: 16, a: -60, s: 0.7 },
];

/** One almond leaf with a centre vein, pointing along +x from the origin. */
const LEAF = "M0 0 C 7 -7.5 18 -7.5 25 0 C 18 7.5 7 7.5 0 0 Z";

export function Flourish({
  corner = "tr",
  className = "",
}: {
  corner?: "tl" | "tr" | "bl" | "br";
  className?: string;
}) {
  return (
    <svg
      className={`flourish flourish--${corner}${className ? ` ${className}` : ""}`}
      viewBox="0 0 120 120"
      aria-hidden="true"
      focusable="false"
    >
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 112 C 38 88 64 60 112 8" strokeWidth="1.2" />
        <path d="M58 64 C 70 66 84 70 96 82" strokeWidth="0.9" />
        {LEAVES.map(({ x, y, a, s }) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}>
            <path d={LEAF} strokeWidth="1" />
            <path d="M2 0 L 21 0" strokeWidth="0.6" />
          </g>
        ))}
        {[
          { x: 76, y: 71, a: 35 },
          { x: 88, y: 77, a: 60 },
        ].map(({ x, y, a }) => (
          <g key={`b-${x}`} transform={`translate(${x} ${y}) rotate(${a}) scale(0.75)`}>
            <path d={LEAF} strokeWidth="1" />
          </g>
        ))}
      </g>
    </svg>
  );
}
