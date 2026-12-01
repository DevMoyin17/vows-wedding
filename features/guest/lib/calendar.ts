import { buildIcs } from "@/lib/invitation/ics";
import type { InvitationView } from "@/lib/invitation/view";

/** Download an .ics file covering every event of the invitation. */
export function downloadWeddingIcs(view: InvitationView): void {
  const blob = new Blob([buildIcs(view)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${view.slug}-wedding.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
