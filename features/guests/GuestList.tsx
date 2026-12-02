"use client";

import { useActionState, useState, useTransition } from "react";
import { normalizePhone, whatsappLink } from "@/lib/phone";
import type { Guest } from "@/lib/guests/load";
import { addGuest, importGuests, markSent, removeGuest, type GuestActionState } from "./actions";

const EMPTY: GuestActionState = {};
const INPUT =
  "block w-full rounded-xl border border-ink/15 bg-cream px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70";
const BUTTON =
  "rounded-full bg-wine px-5 py-2.5 text-sm font-semibold text-paper hover:bg-wine-dark disabled:opacity-50";

function Status({ state }: { state: GuestActionState }) {
  return (
    <>
      {state.error && <p className="mt-2 text-sm text-wine-dark">{state.error}</p>}
      {state.message && <p className="mt-2 text-sm text-ink">{state.message}</p>}
      {state.problems && state.problems.length > 0 && (
        <ul className="mt-2 list-disc pl-5 text-sm text-muted">
          {state.problems.slice(0, 8).map((p) => (
            <li key={p}>{p}</li>
          ))}
          {state.problems.length > 8 && <li>…and {state.problems.length - 8} more.</li>}
        </ul>
      )}
    </>
  );
}

/**
 * Luxe guest list: add guests one by one or paste a list, then send each
 * their personal link on WhatsApp (their name and seats are on the invitation).
 */
export function GuestList({
  id,
  guests,
  baseUrl,
  names,
  replied,
}: {
  id: string;
  guests: Guest[];
  /** The invitation's public address; personal links add ?g=<token>. */
  baseUrl: string;
  names: string;
  /** guest id → "accepts" | "declines" for guests who have replied */
  replied: Record<string, "accepts" | "declines">;
}) {
  const [addState, add, adding] = useActionState(addGuest.bind(null, id), EMPTY);
  const [importState, doImport, importing] = useActionState(importGuests.bind(null, id), EMPTY);
  const [showImport, setShowImport] = useState(false);
  const [busy, start] = useTransition();
  const [copied, setCopied] = useState<string | null>(null);

  const linkFor = (g: Guest) => `${baseUrl}?g=${g.token}`;
  const messageFor = (g: Guest) =>
    `Dear ${g.name}, ${names} would love you to celebrate their wedding with them. ` +
    `Your personal invitation${g.seats > 1 ? ` (for ${g.seats})` : ""}: ${linkFor(g)}`;

  return (
    <div className="space-y-6">
      <form action={add} className="rounded-2xl border border-ink/10 bg-paper p-5">
        <p className="font-medium text-ink">Add a guest</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <input
            name="name"
            required
            maxLength={120}
            placeholder="Name"
            aria-label="Name"
            className={INPUT}
          />
          <input
            name="phone"
            maxLength={40}
            placeholder="WhatsApp number"
            aria-label="WhatsApp number"
            className={INPUT}
          />
          <input
            name="group"
            maxLength={60}
            placeholder="Group (optional)"
            aria-label="Group"
            className={INPUT}
          />
          <input
            name="seats"
            type="number"
            min={1}
            max={20}
            defaultValue={1}
            aria-label="Seats"
            className={INPUT}
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-4">
          <button type="submit" disabled={adding} className={BUTTON}>
            {adding ? "Adding…" : "Add guest"}
          </button>
          <button
            type="button"
            onClick={() => setShowImport((v) => !v)}
            className="text-sm font-medium text-wine underline underline-offset-4"
          >
            {showImport ? "Hide" : "Paste a list instead"}
          </button>
        </div>
        <Status state={addState} />
      </form>

      {showImport && (
        <form action={doImport} className="rounded-2xl border border-ink/10 bg-paper p-5">
          <label htmlFor="guest-list" className="font-medium text-ink">
            Paste your list
          </label>
          <p className="mt-1 text-sm text-muted">
            One guest per line: name, phone, group, seats. Copy straight from a spreadsheet; only
            the name is required.
          </p>
          <textarea
            id="guest-list"
            name="list"
            rows={7}
            placeholder={
              "Ada Obi, 08031234567, Bride's family, 2\nTobi Ade, 08099887766, Friends, 1"
            }
            className={`${INPUT} mt-3 font-mono`}
          />
          <button type="submit" disabled={importing} className={`${BUTTON} mt-3`}>
            {importing ? "Importing…" : "Import guests"}
          </button>
          <Status state={importState} />
        </form>
      )}

      {guests.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-ink/20 p-8 text-center text-sm text-muted">
          No guests yet. Each guest you add gets their own link with their name and seats.
        </p>
      ) : (
        <ul className="divide-y divide-ink/10 rounded-2xl border border-ink/10 bg-paper">
          {guests.map((g) => {
            const reply = replied[g.id];
            const canWhatsApp = normalizePhone(g.phone) !== null;
            return (
              <li key={g.id} className="space-y-3 px-5 py-4">
                <div className="min-w-0">
                  <p className="font-medium text-ink">
                    {g.name}
                    <span className="ml-2 text-sm font-normal text-muted">
                      {g.seats} seat{g.seats === 1 ? "" : "s"}
                      {g.group ? ` · ${g.group}` : ""}
                    </span>
                  </p>
                  <p className="text-sm text-muted">
                    {reply === "accepts"
                      ? "Coming"
                      : reply === "declines"
                        ? "Can't make it"
                        : g.sentAt
                          ? "Sent, no reply yet"
                          : "Not sent yet"}
                    {g.phone ? ` · ${g.phone}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  {canWhatsApp ? (
                    <a
                      href={whatsappLink(normalizePhone(g.phone)!, messageFor(g))}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() =>
                        start(async () => {
                          await markSent(id, g.id);
                        })
                      }
                      className="rounded-full bg-[#1f8f4e] px-4 py-2 font-semibold text-white hover:brightness-95"
                    >
                      {g.sentAt ? "Send again" : "Send on WhatsApp"}
                    </a>
                  ) : (
                    <span className="text-muted">Add a number to send on WhatsApp</span>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(linkFor(g));
                        setCopied(g.id);
                        setTimeout(() => setCopied(null), 1800);
                      } catch {
                        /* clipboard blocked */
                      }
                    }}
                    className="font-medium text-wine underline underline-offset-4"
                  >
                    {copied === g.id ? "Copied" : "Copy link"}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      if (confirm(`Remove ${g.name}? Their link and any reply will be removed.`)) {
                        start(async () => {
                          await removeGuest(id, g.id);
                        });
                      }
                    }}
                    className="text-muted hover:text-wine-dark"
                  >
                    Remove
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
