"use client";

import { useState, useTransition } from "react";
import { setSectionShown } from "./actions";
import { toast } from "@/features/toast/toast";

/**
 * "Show on your invitation": lets a couple switch a section off entirely.
 * Saves straight away; like every edit it reaches guests on publish.
 */
export function SectionSwitch({
  id,
  section,
  label,
  shown: initial,
}: {
  id: string;
  section: string;
  /** e.g. "the gallery" */
  label: string;
  shown: boolean;
}) {
  const [shown, setShown] = useState(initial);
  const setError = (message: string | null) => {
    if (message) toast(message, "error");
  };
  const [pending, startTransition] = useTransition();

  const toggle = () => {
    const next = !shown;
    setShown(next);
    setError("");
    startTransition(async () => {
      const result = await setSectionShown(id, section, next);
      if (!result.ok) {
        setShown(!next);
        setError(result.error);
      } else {
        toast(next ? "Shown on your invitation" : "Hidden from your invitation", "success");
      }
    });
  };

  return (
    <div className="mb-8 rounded-2xl border border-ink/10 bg-paper p-4">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-ink">Show on your invitation</p>
          <p className="text-sm text-muted">
            {shown
              ? `Guests see ${label}. Switch it off if you don't want to use it.`
              : `Hidden: guests won't see ${label}. Your details are kept if you switch it back on.`}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={shown}
          aria-label={`Show ${label} on your invitation`}
          disabled={pending}
          onClick={toggle}
          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-wine focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-60 ${
            shown ? "bg-wine" : "bg-ink/25"
          }`}
        >
          <span
            aria-hidden="true"
            className={`absolute top-1 left-1 size-5 rounded-full bg-white shadow transition-transform ${
              shown ? "translate-x-5" : ""
            }`}
          />
        </button>
      </div>
    </div>
  );
}
