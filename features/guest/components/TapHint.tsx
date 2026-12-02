"use client";

/**
 * "Tap the seal to open": a quiet cue in place of a button. It is still a real
 * button, so keyboard and screen-reader users can open the invitation too.
 */
export function TapHint({
  onOpen,
  disabled = false,
  className = "",
}: {
  onOpen: () => void;
  disabled?: boolean;
  className?: string;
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
      <span>Tap the seal to open</span>
    </button>
  );
}
