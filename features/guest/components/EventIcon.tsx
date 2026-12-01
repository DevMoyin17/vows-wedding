/**
 * A small line icon for an event, chosen from its label, for templates that
 * show the day as a timeline. base.css hides `.venue-card__icon`; templates
 * opt in.
 */
type Kind = "rings" | "dinner" | "music" | "guests" | "traditional" | "heart";

export function eventIconKind(label: string): Kind {
  const l = label.toLowerCase();
  if (/(reception|dinner|lunch|banquet|feast)/.test(l)) return "dinner";
  if (/(party|dance|celebration|after)/.test(l)) return "music";
  if (/(arrival|welcome|guests)/.test(l)) return "guests";
  if (/(traditional|engagement|introduction|igba|nikkah)/.test(l)) return "traditional";
  if (/(church|ceremony|wedding|vows|mass|service)/.test(l)) return "rings";
  return "heart";
}

const PATHS: Record<Kind, React.ReactNode> = {
  rings: (
    <>
      <circle cx="9.5" cy="14" r="5.5" />
      <circle cx="14.5" cy="14" r="5.5" />
      <path d="M12 5.5 L 13.5 3.5 L 15 5.5 L 13.5 7 Z" />
    </>
  ),
  dinner: (
    <>
      <path d="M4 16.5 H 20" />
      <path d="M5.5 16.5 A 6.5 6.5 0 0 1 18.5 16.5" />
      <path d="M12 8 V 10" />
      <circle cx="12" cy="7" r="1" />
      <path d="M3 19 H 21" />
    </>
  ),
  music: (
    <>
      <path d="M9 17 V 6 L 18 4 V 15" />
      <circle cx="7" cy="17" r="2" />
      <circle cx="16" cy="15" r="2" />
    </>
  ),
  guests: (
    <>
      <circle cx="8.5" cy="9" r="2.5" />
      <circle cx="15.5" cy="9" r="2.5" />
      <path d="M4 18 C 4 14.5 13 14.5 13 18" />
      <path d="M11 18 C 11 14.5 20 14.5 20 18" />
    </>
  ),
  traditional: (
    <>
      <path d="M12 3 L 13.8 8.2 L 19 10 L 13.8 11.8 L 12 17 L 10.2 11.8 L 5 10 L 10.2 8.2 Z" />
      <path d="M12 19.5 V 21" />
      <path d="M6 18 L 7 19" />
      <path d="M18 18 L 17 19" />
    </>
  ),
  heart: (
    <path d="M12 19 C 5 14 3.5 10.5 5.5 8 C 7.5 5.6 10.6 6.4 12 8.6 C 13.4 6.4 16.5 5.6 18.5 8 C 20.5 10.5 19 14 12 19 Z" />
  ),
};

export function EventIcon({ label }: { label: string }) {
  return (
    <span className="venue-card__icon" aria-hidden="true">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {PATHS[eventIconKind(label)]}
      </svg>
    </span>
  );
}
