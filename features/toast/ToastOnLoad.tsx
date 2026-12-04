"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { toast, type ToastTone } from "./toast";

/**
 * Shows a toast once when a page arrives with a message (after paying,
 * publishing, signing out, …). `stamp` shows it again when it changes (a form
 * that fails twice in a row); `clear` removes the query keys that carried the
 * message, so reloading the page does not repeat it.
 */
export function ToastOnLoad({
  tone = "notice",
  children,
  stamp,
  clear = [],
}: {
  tone?: ToastTone;
  children: ReactNode;
  stamp?: unknown;
  clear?: string[];
}) {
  const shown = useRef<unknown>(Symbol("never"));
  const content = useRef(children);
  useEffect(() => {
    content.current = children;
  });

  const key = stamp ?? true;
  const clearKeys = clear.join(",");
  useEffect(() => {
    if (shown.current === key) return;
    shown.current = key;
    toast(content.current, tone);
    if (clearKeys) {
      const url = new URL(window.location.href);
      for (const k of clearKeys.split(",")) url.searchParams.delete(k);
      window.history.replaceState(window.history.state, "", url);
    }
  }, [key, tone, clearKeys]);

  return null;
}
