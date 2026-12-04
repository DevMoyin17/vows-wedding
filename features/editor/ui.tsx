"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useId, useState, type ReactNode } from "react";

/** Fired after a successful save so the preview reloads. */
export const SAVED_EVENT = "vows:draft-saved";

/**
 * Where the current editor section goes next. `last` means there is no section
 * after this one, so the action finishes at the invitation overview.
 */
export type NextStep = { href: string; title: string; last?: boolean };

const NextStepContext = createContext<NextStep | null>(null);

export function NextStepProvider({ value, children }: { value: NextStep; children: ReactNode }) {
  return <NextStepContext.Provider value={value}>{children}</NextStepContext.Provider>;
}

/** The next editor destination, resolved by the section page. */
export function useNextStep() {
  return useContext(NextStepContext);
}

export const inputClass =
  "block w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-base text-ink shadow-sm outline-none transition placeholder:text-muted/60 focus:border-wine focus:ring-4 focus:ring-wine/10 aria-invalid:border-wine/60";

export function Field({
  label,
  name,
  defaultValue,
  error,
  hint,
  type = "text",
  placeholder,
  maxLength,
  required,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  error?: string;
  hint?: string;
  type?: string;
  placeholder?: string;
  maxLength?: number;
  required?: boolean;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
        {required && <span className="text-wine"> *</span>}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        defaultValue={defaultValue}
        placeholder={placeholder}
        maxLength={maxLength}
        aria-invalid={error ? true : undefined}
        className={`${inputClass} mt-1.5`}
      />
      {error ? (
        <p className="mt-1.5 text-sm text-wine-dark">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-sm text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function TextArea({
  label,
  name,
  defaultValue,
  error,
  hint,
  rows = 4,
  maxLength,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  error?: string;
  hint?: string;
  rows?: number;
  maxLength?: number;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
      </label>
      <textarea
        id={id}
        name={name}
        rows={rows}
        defaultValue={defaultValue}
        maxLength={maxLength}
        aria-invalid={error ? true : undefined}
        className={`${inputClass} mt-1.5 leading-relaxed`}
      />
      {error ? (
        <p className="mt-1.5 text-sm text-wine-dark">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-sm text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

/**
 * The bottom bar of every section form. Saving leaves a small tooltip over the
 * Save button for a moment; the error and progress stay inline. Next saves the
 * section first, then opens the next editable section.
 */
export function SaveBar({
  pending,
  ok,
  savedAt,
  error,
  onNext,
}: {
  pending: boolean;
  ok?: boolean;
  savedAt?: number;
  error?: string;
  onNext?: () => void;
}) {
  const next = useNextStep();

  // tell the preview to reload once per successful save
  useEffect(() => {
    if (ok && savedAt) window.dispatchEvent(new CustomEvent(SAVED_EVENT));
  }, [ok, savedAt]);

  const nextLabel = next ? (next.last ? "Finish" : "Next") : null;
  const nextTitle = next
    ? next.last
      ? "Save and finish editing"
      : `Save and continue to ${next.title}`
    : undefined;

  return (
    <div className="sticky bottom-0 z-10 -mx-5 mt-8 border-t border-ink/10 bg-cream/95 px-5 py-4 backdrop-blur sm:-mx-8 sm:px-8">
      <div className="flex items-center gap-3">
        <p className="min-w-0 flex-1 text-sm" aria-live="polite">
          {pending ? (
            <span className="text-muted">Saving…</span>
          ) : error ? (
            <span className="text-wine-dark">{error}</span>
          ) : null}
        </p>

        <div className="flex shrink-0 items-center gap-2">
          <div className="relative">
            <button
              type="submit"
              disabled={pending}
              className="rounded-full bg-wine px-6 py-3 text-sm font-semibold text-paper shadow-[0_10px_24px_rgba(163,38,62,0.22)] transition hover:bg-wine-dark disabled:cursor-wait disabled:opacity-70"
            >
              {pending ? "Saving…" : "Save"}
            </button>

            {ok && savedAt && !pending && (
              <span
                key={savedAt}
                role="status"
                className="editor-save-tooltip pointer-events-none absolute right-0 bottom-full mb-3 flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 text-xs font-medium whitespace-nowrap text-paper shadow-lg"
              >
                <span aria-hidden="true">✓</span>
                Saved to your draft
                <span
                  aria-hidden="true"
                  className="absolute top-full right-5 -mt-1 size-2 rotate-45 bg-ink"
                />
              </span>
            )}
          </div>

          {next && nextLabel && (
            <button
              type="button"
              onClick={onNext}
              disabled={pending || !onNext}
              title={nextTitle}
              aria-label={nextTitle}
              className="rounded-full border border-wine/30 bg-paper px-5 py-3 text-sm font-semibold text-wine transition hover:border-wine hover:bg-wine/5 disabled:cursor-wait disabled:opacity-60"
            >
              {nextLabel}
              <span aria-hidden="true" className="ml-1.5">
                →
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * The "Next" bar for sections that save as they go (photos, gallery, music)
 * or that the package does not include: nothing to save, only the way on.
 */
export function NextBar() {
  const next = useNextStep();
  if (!next) return null;
  const label = next.last ? "Finish" : "Next";
  const title = next.last ? "Finish editing" : `Continue to ${next.title}`;
  return (
    <div className="sticky bottom-0 z-10 -mx-5 mt-8 border-t border-ink/10 bg-cream/95 px-5 py-4 backdrop-blur sm:-mx-8 sm:px-8">
      <div className="flex items-center gap-3">
        <p className="min-w-0 flex-1 text-sm text-muted">
          {next.last ? "Changes here save as you make them." : `Up next: ${next.title}`}
        </p>
        <Link
          href={next.href}
          title={title}
          aria-label={title}
          className="shrink-0 rounded-full bg-wine px-6 py-3 text-sm font-semibold text-paper shadow-[0_10px_24px_rgba(163,38,62,0.22)] transition hover:bg-wine-dark"
        >
          {label}
          <span aria-hidden="true" className="ml-1.5">
            →
          </span>
        </Link>
      </div>
    </div>
  );
}

/** The draft in a phone frame; reloads after every save. */
export function PreviewFrame({ src }: { src: string }) {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const reload = () => setVersion((v) => v + 1);
    window.addEventListener(SAVED_EVENT, reload);
    return () => window.removeEventListener(SAVED_EVENT, reload);
  }, []);

  return (
    <div className="mx-auto w-[300px]">
      <div className="relative rounded-[44px] bg-gradient-to-b from-[#2c1a1f] to-[#120a0c] p-[9px] shadow-[0_30px_70px_rgba(47,14,29,0.25)]">
        <span className="absolute top-4 left-1/2 z-10 h-5 w-[76px] -translate-x-1/2 rounded-full bg-[#0b0607]" />
        <div className="overflow-hidden rounded-[36px] bg-cream">
          {/* the invitation is designed for a 390px phone; draw it at that size and scale down */}
          <div className="h-[608px] w-[282px] overflow-hidden">
            <iframe
              key={version}
              src={src}
              title="Preview of your invitation"
              className="h-[844px] w-[390px] origin-top-left scale-[0.7231] border-0"
            />
          </div>
        </div>
      </div>
      <a
        href={src}
        target="_blank"
        rel="noreferrer"
        className="mt-3 block text-center text-sm font-semibold text-wine underline underline-offset-4"
      >
        Open the full preview
      </a>
    </div>
  );
}
