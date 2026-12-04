"use client";

import { useId, useMemo, useRef } from "react";
import { calendarEntry, calendarLink, type CalendarProvider } from "@/lib/invitation/ics";
import { useInvitation } from "../context";
import { downloadWeddingIcs } from "../lib/calendar";

const WEB: { provider: CalendarProvider; label: string }[] = [
  { provider: "google", label: "Google Calendar" },
  { provider: "outlook", label: "Outlook.com" },
  { provider: "office365", label: "Office 365" },
  { provider: "yahoo", label: "Yahoo Calendar" },
];

/**
 * "Add to calendar": a button that opens a small chooser. Google, Outlook,
 * Office 365 and Yahoo open their own "new event" page with the wedding
 * filled in; Apple Calendar (and any other app) gets the hosted .ics, served
 * inline so the phone offers to add it rather than saving a file.
 *
 * `event` is one ceremony's index; without it the whole day is added.
 * The chooser is a native modal <dialog>: it traps focus, closes on Escape
 * and inherits the template's colours from the invitation root.
 */
export function AddToCalendar({
  className,
  event,
  label = "Add to calendar",
}: {
  className: string;
  event?: number;
  label?: string;
}) {
  const { view, preview } = useInvitation();
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const entry = useMemo(() => calendarEntry(view, event), [view, event]);
  const ics = `/i/${view.slug}/event.ics${event !== undefined ? `?event=${event}` : ""}`;
  const close = () => dialog.current?.close();

  return (
    <>
      <button
        type="button"
        className={className}
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        {label}
      </button>
      <dialog
        ref={dialog}
        className="cal-sheet"
        aria-labelledby={titleId}
        onClick={(e) => {
          // a click on the backdrop lands on the dialog itself
          if (e.target === e.currentTarget) close();
        }}
      >
        <div className="cal-sheet__inner">
          <p className="cal-sheet__title" id={titleId}>
            Add to your calendar
          </p>
          <p className="cal-sheet__event">{entry.title}</p>
          <ul className="cal-sheet__list">
            <li>
              {preview ? (
                <button
                  type="button"
                  className="cal-sheet__option"
                  onClick={() => {
                    downloadWeddingIcs(view, event);
                    close();
                  }}
                >
                  Apple Calendar
                </button>
              ) : (
                <a className="cal-sheet__option" href={ics} onClick={close}>
                  Apple Calendar
                </a>
              )}
            </li>
            {WEB.map((w) => (
              <li key={w.provider}>
                <a
                  className="cal-sheet__option"
                  href={calendarLink(w.provider, entry)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={close}
                >
                  {w.label}
                  <span className="visually-hidden"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
          <button type="button" className="cal-sheet__close" onClick={close}>
            Close
          </button>
        </div>
      </dialog>
    </>
  );
}
