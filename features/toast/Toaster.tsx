"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { takeToasts, TOAST_EVENT, type ToastMessage } from "./toast";

/** How long a toast stays: errors longer, so there is time to read them. */
const STAY = { notice: 5000, success: 3500, error: 8000 } as const;
const MAX = 3;

/**
 * Where toasts appear: bottom centre on phones, bottom right on wider
 * screens. Announced to screen readers (errors assertively). Hovering or
 * focusing a toast keeps it until the pointer or focus leaves.
 */
export function Toaster() {
  const [items, setItems] = useState<ToastMessage[]>([]);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const dismiss = useCallback((id: number) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setItems((all) => all.filter((t) => t.id !== id));
  }, []);

  const schedule = useCallback(
    (t: ToastMessage) => {
      clearTimeout(timers.current.get(t.id));
      timers.current.set(
        t.id,
        setTimeout(() => dismiss(t.id), STAY[t.tone]),
      );
    },
    [dismiss],
  );

  useEffect(() => {
    const onToast = () => {
      const fresh = takeToasts();
      if (!fresh.length) return;
      setItems((all) => [...all, ...fresh].slice(-MAX));
      fresh.forEach(schedule);
    };
    window.addEventListener(TOAST_EVENT, onToast);
    onToast(); // any asked for before this mounted
    const all = timers.current;
    return () => {
      window.removeEventListener(TOAST_EVENT, onToast);
      for (const timer of all.values()) clearTimeout(timer);
    };
  }, [schedule]);

  const hold = (id: number) => clearTimeout(timers.current.get(id));

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[100] flex flex-col items-center gap-2 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:items-end sm:p-6">
      {items.map((t) => (
        <div
          key={t.id}
          role={t.tone === "error" ? "alert" : "status"}
          aria-live={t.tone === "error" ? "assertive" : "polite"}
          onMouseEnter={() => hold(t.id)}
          onMouseLeave={() => schedule(t)}
          onFocus={() => hold(t.id)}
          onBlur={() => schedule(t)}
          className={`toast pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-[0_16px_40px_rgba(30,20,20,0.22)] ${
            t.tone === "error"
              ? "bg-wine-dark text-paper"
              : t.tone === "success"
                ? "bg-ink text-paper"
                : "border border-ink/10 bg-paper text-ink"
          }`}
        >
          <span aria-hidden="true" className="mt-0.5 shrink-0">
            {t.tone === "error" ? "!" : t.tone === "success" ? "✓" : "•"}
          </span>
          <div className="min-w-0 flex-1 [&_a]:font-semibold [&_a]:underline [&_a]:underline-offset-4">
            {t.content}
          </div>
          <button
            type="button"
            onClick={() => dismiss(t.id)}
            aria-label="Dismiss"
            className="-m-1 shrink-0 rounded-full p-1 opacity-70 transition hover:opacity-100"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
              <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.6" />
            </svg>
          </button>
        </div>
      ))}
    </div>
  );
}
