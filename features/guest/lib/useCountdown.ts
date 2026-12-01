"use client";

import { useEffect, useState } from "react";

/**
 * Milliseconds until `target` (a timestamp), ticking once a second.
 * Returns null until mounted so the server and first client render match.
 */
export function useCountdown(target: number): number | null {
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setLeft(Math.max(0, target - Date.now()));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [target]);

  return left;
}
