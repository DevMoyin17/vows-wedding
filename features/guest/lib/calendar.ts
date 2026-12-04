import { buildIcs } from "@/lib/invitation/ics";
import type { InvitationView } from "@/lib/invitation/view";

/**
 * Save the .ics file from the browser. Only the couple's own preview uses
 * this (a draft has no hosted /i/<slug>/event.ics yet); guests get the
 * calendar chooser in components/AddToCalendar.tsx.
 */
export function downloadWeddingIcs(view: InvitationView, event?: number): void {
  const blob = new Blob([buildIcs(view, new Date(), { event })], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${view.slug}-wedding.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
