"use client";

import { useActionState, useTransition } from "react";
import {
  grantPackage,
  markRefunded,
  releaseSlug,
  reserveSlug,
  setExpiry,
  setInvitationStatus,
  setPrice,
  setRole,
  setTemplate,
  type AdminState,
} from "./actions";

const EMPTY: AdminState = {};
const INPUT =
  "block w-full rounded-xl border border-ink/15 bg-cream px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70";
/** For inputs that sit in a row next to their button. */
const INLINE =
  "rounded-xl border border-ink/15 bg-cream px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70";
const BUTTON =
  "rounded-full bg-ink px-4 py-2 text-sm font-semibold text-paper hover:bg-ink/85 disabled:opacity-50";
const DANGER =
  "rounded-full bg-wine px-4 py-2 text-sm font-semibold text-paper hover:bg-wine-dark disabled:opacity-50";

function Result({ state }: { state: AdminState }) {
  if (state.error) return <p className="text-sm text-wine-dark">{state.error}</p>;
  if (state.message) return <p className="text-sm text-[#1f6b3d]">{state.message}</p>;
  return null;
}

/** Unpublish / put back live / archive, always with a reason for the log. */
export function StatusForm({ id, status }: { id: string; status: string }) {
  const [state, action, pending] = useActionState(setInvitationStatus.bind(null, id), EMPTY);
  const options =
    status === "published"
      ? [
          ["draft", "Unpublish (take it offline)"],
          ["archived", "Archive"],
        ]
      : status === "archived"
        ? [["published", "Put it back live"]]
        : [
            ["published", "Put it back live (if it was paid and published before)"],
            ["archived", "Archive"],
          ];
  return (
    <form action={action} className="space-y-3">
      <select name="status" className={INPUT} defaultValue={options[0]?.[0]}>
        {options.map(([v, label]) => (
          <option key={v} value={v}>
            {label}
          </option>
        ))}
      </select>
      <input
        name="reason"
        required
        maxLength={300}
        placeholder="Reason (for the activity log)"
        className={INPUT}
      />
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className={DANGER}>
          {pending ? "Saving…" : "Apply"}
        </button>
        <Result state={state} />
      </div>
    </form>
  );
}

export function GrantForm({ id, current }: { id: string; current: string | null }) {
  const [state, action, pending] = useActionState(grantPackage.bind(null, id), EMPTY);
  return (
    <form action={action} className="space-y-3">
      <select name="package" defaultValue={current ?? "essential"} className={INPUT}>
        <option value="essential">Essential</option>
        <option value="signature">Signature</option>
        <option value="luxe">Luxe</option>
      </select>
      <input
        name="reason"
        required
        maxLength={300}
        placeholder="Why (complimentary, payment issue…)"
        className={INPUT}
      />
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className={BUTTON}>
          {pending ? "Saving…" : "Give package"}
        </button>
        <Result state={state} />
      </div>
    </form>
  );
}

export function ExpiryForm({ id, current }: { id: string; current: string | null }) {
  const [state, action, pending] = useActionState(setExpiry.bind(null, id), EMPTY);
  return (
    <form action={action} className="space-y-3">
      <input
        type="date"
        name="date"
        defaultValue={current ? current.slice(0, 10) : ""}
        aria-label="Archive date"
        className={INPUT}
      />
      <input name="reason" maxLength={300} placeholder="Reason (optional)" className={INPUT} />
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className={BUTTON}>
          {pending ? "Saving…" : "Set archive date"}
        </button>
        <Result state={state} />
      </div>
      <p className="text-xs text-muted">Leave the date empty to keep it online indefinitely.</p>
    </form>
  );
}

export function RefundForm({ orderId }: { orderId: string }) {
  const [state, action, pending] = useActionState(markRefunded.bind(null, orderId), EMPTY);
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm("Mark this order refunded? Make the refund in the Bachs dashboard first.")) {
          e.preventDefault();
        }
      }}
      className="flex flex-wrap items-center gap-2"
    >
      <input
        name="note"
        maxLength={300}
        placeholder="Note"
        aria-label="Refund note"
        className={`${INLINE} w-40`}
      />
      <button type="submit" disabled={pending} className={DANGER}>
        Refunded
      </button>
      <Result state={state} />
    </form>
  );
}

export function TemplateForm({
  slug,
  active,
  minPackage,
}: {
  slug: string;
  active: boolean;
  minPackage: string;
}) {
  const [state, action, pending] = useActionState(setTemplate.bind(null, slug), EMPTY);
  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <label className="flex items-center gap-2 text-sm text-ink">
        <input
          type="checkbox"
          name="active"
          defaultChecked={active}
          className="size-4 accent-[#a3263e]"
        />
        Offered
      </label>
      <select
        name="min"
        defaultValue={minPackage}
        aria-label="From package"
        className={`${INLINE} w-40`}
      >
        <option value="essential">Essential and up</option>
        <option value="signature">Signature and up</option>
        <option value="luxe">Luxe only</option>
      </select>
      <button type="submit" disabled={pending} className={BUTTON}>
        Save
      </button>
      <Result state={state} />
    </form>
  );
}

export function PriceForm({ pkg, naira }: { pkg: string; naira: number }) {
  const [state, action, pending] = useActionState(setPrice.bind(null, pkg), EMPTY);
  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <span className="text-sm text-muted">₦</span>
      <input
        name="naira"
        inputMode="numeric"
        defaultValue={naira}
        aria-label="Price in naira"
        className={`${INLINE} w-36`}
      />
      <button type="submit" disabled={pending} className={BUTTON}>
        Save
      </button>
      <Result state={state} />
    </form>
  );
}

export function RoleForm({ userId, role }: { userId: string; role: string }) {
  const [state, action, pending] = useActionState(setRole.bind(null, userId), EMPTY);
  const next = role === "admin" ? "couple" : "admin";
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (
          !confirm(
            next === "admin" ? "Give this person full admin access?" : "Remove admin access?",
          )
        ) {
          e.preventDefault();
        }
      }}
      className="flex flex-wrap items-center gap-3"
    >
      <input type="hidden" name="role" value={next} />
      <button type="submit" disabled={pending} className={next === "admin" ? DANGER : BUTTON}>
        {next === "admin" ? "Make admin" : "Remove admin access"}
      </button>
      <Result state={state} />
    </form>
  );
}

export function ReserveForm() {
  const [state, action, pending] = useActionState(reserveSlug, EMPTY);
  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <input
        name="slug"
        required
        maxLength={40}
        placeholder="address-to-hold"
        aria-label="Address"
        className={`${INLINE} w-60`}
      />
      <button type="submit" disabled={pending} className={BUTTON}>
        Reserve
      </button>
      <Result state={state} />
    </form>
  );
}

export function ReleaseButton({ slug }: { slug: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (confirm(`Let couples use “${slug}”?`))
          start(async () => {
            await releaseSlug(slug);
          });
      }}
      className="text-sm text-muted hover:text-wine-dark disabled:opacity-50"
    >
      Release
    </button>
  );
}
