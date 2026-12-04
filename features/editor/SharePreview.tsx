"use client";

import { useState, useTransition } from "react";
import { sharePreview, stopSharingPreview } from "./share-actions";
import { toast } from "@/features/toast/toast";

/**
 * The private preview link: send the draft to family or a planner before
 * going live. Replies are off on the link, and it can be switched off.
 */
export function SharePreview({
  id,
  token: initial,
  origin,
}: {
  id: string;
  token: string | null;
  origin: string;
}) {
  const [token, setToken] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const url = token ? `${origin}/p/${token}` : null;

  const turnOn = () =>
    start(async () => {
      setError(null);
      const r = await sharePreview(id);
      if (r.error) setError(r.error);
      else if (r.token) setToken(r.token);
    });
  const turnOff = () =>
    start(async () => {
      setError(null);
      const r = await stopSharingPreview(id);
      if (r.error) setError(r.error);
      else setToken(null);
    });
  const copy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast("Link copied", "success");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Copy the link by selecting it.");
    }
  };

  return (
    <div className="mt-5 border-t border-ink/10 pt-5">
      <p className="text-sm font-medium text-ink">Share a private preview</p>
      <p className="mt-1 text-sm text-muted">
        Send the draft to family or your planner. Replies stay off until you go live.
      </p>
      {url ? (
        <div className="mt-3 space-y-3">
          <input
            readOnly
            value={url}
            onFocus={(e) => e.currentTarget.select()}
            aria-label="Private preview link"
            className="block w-full rounded-xl border border-ink/15 bg-cream px-4 py-3 text-sm text-ink"
          />
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={copy}
              className="rounded-full bg-wine px-5 py-2.5 text-sm font-semibold text-paper hover:bg-wine-dark"
            >
              {copied ? "Copied" : "Copy link"}
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`Have a look at our invitation before it goes live: ${url}`)}`}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-ink/15 px-5 py-2.5 text-sm font-semibold text-ink hover:bg-ink/5"
            >
              Send on WhatsApp
            </a>
            <button
              type="button"
              onClick={turnOff}
              disabled={pending}
              className="text-sm font-medium text-muted underline underline-offset-4 hover:text-ink disabled:opacity-50"
            >
              Switch the link off
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={turnOn}
          disabled={pending}
          className="mt-3 rounded-full border border-ink/15 px-5 py-2.5 text-sm font-semibold text-ink hover:bg-ink/5 disabled:opacity-50"
        >
          {pending ? "Creating…" : "Create a preview link"}
        </button>
      )}
      {error && <p className="mt-2 text-sm text-wine-dark">{error}</p>}
    </div>
  );
}
