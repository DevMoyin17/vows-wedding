"use client";

import { useState } from "react";
import { toast } from "@/features/toast/toast";

/**
 * Everything a couple needs to send their live invitation: the address, a
 * ready WhatsApp message and a QR code for printed cards and signage.
 */
export function ShareKit({
  id,
  url,
  names,
  qrSvg,
}: {
  id: string;
  url: string;
  names: string;
  qrSvg: string;
}) {
  const [copied, setCopied] = useState(false);
  const message = `${names} invite you to their wedding. Open your invitation: ${url}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast("Link copied", "success");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* the address is selectable in the field */
    }
  };

  return (
    <div className="rounded-2xl border border-ink/10 bg-paper p-6">
      <p className="font-display text-2xl text-ink">Share your invitation</p>
      <p className="mt-1 text-sm text-muted">
        Send the link, or print the QR code on cards and signs.
      </p>
      <div className="mt-4 grid gap-6 sm:grid-cols-[1fr_auto] sm:items-start">
        <div className="space-y-3">
          <input
            readOnly
            value={url}
            onFocus={(e) => e.currentTarget.select()}
            aria-label="Your invitation's address"
            className="block w-full rounded-xl border border-ink/15 bg-cream px-4 py-3 text-sm text-ink"
          />
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={copy}
              className="rounded-full bg-wine px-5 py-2.5 text-sm font-semibold text-paper hover:bg-wine-dark"
            >
              {copied ? "Copied" : "Copy link"}
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(message)}`}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-ink/15 px-5 py-2.5 text-sm font-semibold text-ink hover:bg-ink/5"
            >
              Send on WhatsApp
            </a>
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-ink/15 px-5 py-2.5 text-sm font-semibold text-ink hover:bg-ink/5"
            >
              Open
            </a>
          </div>
        </div>
        <div className="grid justify-items-center gap-2">
          <div
            className="h-36 w-36 rounded-xl bg-white p-2 shadow-sm ring-1 ring-ink/10 [&>svg]:h-full [&>svg]:w-full"
            role="img"
            aria-label={`QR code for ${url}`}
            dangerouslySetInnerHTML={{ __html: qrSvg }}
          />
          <a
            href={`/dashboard/${id}/qr`}
            download
            className="text-sm font-semibold text-wine underline underline-offset-4"
          >
            Download QR (PNG)
          </a>
        </div>
      </div>
    </div>
  );
}
