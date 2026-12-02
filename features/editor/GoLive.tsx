"use client";

import { useActionState, useTransition } from "react";
import { changePackage, goLive, type PublishState } from "./publish-actions";

const EMPTY: PublishState = {};
const NAMES = { essential: "Essential", signature: "Signature", luxe: "Luxe" } as const;
type Pkg = keyof typeof NAMES;

export function GoLivePanel({
  id,
  ready,
  live,
  paid,
  pkg,
  paidPkg,
  dueLabel,
  prices,
}: {
  id: string;
  /** The draft passes the full content schema. */
  ready: boolean;
  live: boolean;
  /** The current package is paid for. */
  paid: boolean;
  pkg: Pkg;
  paidPkg: Pkg | null;
  /** "₦20,000" or "₦15,000 (upgrade)" */
  dueLabel: string;
  prices: Record<Pkg, string>;
}) {
  const [state, action, pending] = useActionState(goLive.bind(null, id), EMPTY);
  const [switching, startSwitch] = useTransition();
  const rank = { essential: 0, signature: 1, luxe: 2 };

  const label = paid ? (live ? "Publish changes" : "Go live") : `Pay ${dueLabel} and go live`;

  return (
    <div className="rounded-2xl border border-ink/10 bg-paper p-6">
      <p className="font-display text-2xl text-ink">
        {live
          ? "Your invitation is live"
          : paid
            ? "Paid and ready to go live"
            : "Ready when you are"}
      </p>
      <p className="mt-1 text-sm text-muted">
        {live
          ? "Edits stay in your draft until you publish them."
          : paid
            ? "Publishing makes your invitation visible to anyone with the link."
            : "You pay once, when you go live. Card, bank transfer or USSD, through Bachs."}
      </p>

      <form action={action} className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={!ready || pending}
          className="rounded-full bg-wine px-6 py-3 text-sm font-semibold text-paper shadow-[0_10px_24px_rgba(163,38,62,0.22)] transition hover:bg-wine-dark disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? "Opening…" : label}
        </button>
        {!ready && (
          <span className="text-sm text-muted">Fill in the sections marked Needed first.</span>
        )}
      </form>
      {state.error && <p className="mt-3 text-sm text-wine-dark">{state.error}</p>}

      <div className="mt-6 border-t border-ink/10 pt-5">
        <label htmlFor="package" className="block text-sm font-medium text-ink">
          Package
        </label>
        <select
          id="package"
          defaultValue={pkg}
          disabled={switching}
          onChange={(e) =>
            startSwitch(async () => {
              const r = await changePackage(id, e.target.value);
              if (r?.error) alert(r.error);
            })
          }
          className="mt-1.5 block w-full rounded-xl border border-ink/15 bg-cream px-4 py-3 text-base text-ink sm:w-72"
        >
          {(Object.keys(NAMES) as Pkg[]).map((p) => (
            <option key={p} value={p} disabled={paidPkg !== null && rank[p] < rank[paidPkg]}>
              {NAMES[p]} · {prices[p]}
              {paidPkg === p ? " (paid)" : ""}
            </option>
          ))}
        </select>
        <p className="mt-1.5 text-sm text-muted">
          {paidPkg
            ? "Upgrading costs only the difference."
            : "Change any time before you go live; your content is kept."}
        </p>
      </div>
    </div>
  );
}
