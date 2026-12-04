import type { ReactNode } from "react";

/**
 * Toasts for the signed-in app (dashboard, admin, sign-in): short messages
 * that slide in, then leave on their own. Call `toast()` from any client code;
 * the <Toaster /> in the app layout shows them.
 */
export type ToastTone = "notice" | "success" | "error";
export type ToastMessage = { id: number; tone: ToastTone; content: ReactNode };

export const TOAST_EVENT = "vows:toast";
let next = 1;
/** toasts waiting for the <Toaster /> (a page can ask before it has mounted) */
const waiting: ToastMessage[] = [];

export function toast(content: ReactNode, tone: ToastTone = "notice") {
  if (typeof window === "undefined") return;
  waiting.push({ id: next++, tone, content });
  window.dispatchEvent(new Event(TOAST_EVENT));
}

/** The toasts not shown yet; the <Toaster /> takes them. */
export function takeToasts(): ToastMessage[] {
  return waiting.splice(0);
}
