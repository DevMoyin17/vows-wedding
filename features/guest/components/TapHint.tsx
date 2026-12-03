"use client";

/**
 * "Tap the seal to open": a quiet cue in place of a button. It is still a real
 * button, so keyboard and screen-reader users can open the invitation too.
 */
export function TapHint({
  onOpen,
  disabled = false,
  className = "",
  label = "Tap the seal to open",
}: {
  onOpen: () => void;
  disabled?: boolean;
  className?: string;
  /** what to tap (designs without a seal say "Tap to open") */
  label?: string;
}) {
  return (
    <button
      type="button"
      className={`tap-hint ${className}`}
      onClick={onOpen}
      disabled={disabled}
      aria-label="Open your invitation"
    >
      <span className="tap-hint__ring" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
