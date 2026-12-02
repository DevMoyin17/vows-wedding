"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { submitPersonalReply, submitSharedReply } from "@/app/(site)/i/[slug]/actions";
import { normalizePhone, whatsappLink } from "@/lib/phone";
import { PearlDivider } from "../components/PearlDivider";
import { Sparkles } from "../components/Sparkles";
import { WaxSeal } from "../components/WaxSeal";
import { Flourish } from "../components/Flourish";
import { useInvitation } from "../context";
import { headingsFor } from "../lib/headings";
import { downloadWeddingIcs } from "../lib/calendar";
import { inView, riseChild, reducedChild } from "../lib/motion";
import {
  readRememberedReply,
  rememberReply,
  RSVP_ERROR_COPY,
  type ReplyChoice,
  type RsvpErrorCode,
  type SavedReply,
} from "../lib/rsvp";

type Status = "loading" | "form" | "success" | "already" | "closed";
type FieldErrors = Partial<Record<"name" | "phone" | "choice" | "form", string>>;

/** Errors that belong next to a field rather than in the connection toast. */
const FIELD_FOR_ERROR: Partial<Record<RsvpErrorCode, keyof FieldErrors>> = {
  name_required: "name",
  invalid_phone: "phone",
  invalid_choice: "choice",
  invalid_count: "form",
  too_many_seats: "form",
  note_too_long: "form",
  guest_not_found: "form",
  invitation_not_found: "form",
};

/**
 * Scene 08 — Reply card · Emerald edition.
 *
 * Two kinds of guest:
 *  - personal link (?g=token): name locked, seats fixed by the couple, saved
 *    reply loaded on the server and editable;
 *  - shared link: name + phone, seats capped per invitation, the reply is
 *    remembered on this device so a returning guest sees "already replied".
 *
 * States: loading, form (validation, sending, network toast), success,
 * already replied, closed.
 */
export function Scene08Rsvp({ onNext, onDetails }: { onNext: () => void; onDetails: () => void }) {
  void onNext; // kept for parity with the legacy props; the success card links to details
  const { view, guest, preview } = useInvitation();
  const reduced = useReducedMotion();
  const child = reduced ? reducedChild : riseChild;

  const maxSeats = guest ? guest.seatsAllowed : view.rsvp.sharedSeatCap;
  const whatsapp = view.content.contact?.whatsapp;

  const [status, setStatus] = useState<Status>("loading");
  const [saved, setSaved] = useState<SavedReply | null>(null);
  const [name, setName] = useState(guest?.name ?? "");
  const [phone, setPhone] = useState("");
  const [choice, setChoice] = useState<ReplyChoice | null>(null);
  const [guests, setGuests] = useState(guest ? guest.seatsAllowed : Math.min(2, maxSeats));
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const choiceRef = useRef<HTMLDivElement>(null);

  /* Decide the first state after mount: the deadline and the device's
     remembered reply are only known in the browser. */
  useEffect(() => {
    const closed = view.rsvp.deadlineIso !== null && Date.now() > Date.parse(view.rsvp.deadlineIso);
    const existing = guest ? guest.reply : readRememberedReply(view.slug);
    /* eslint-disable react-hooks/set-state-in-effect -- one-time sync from browser-only state */
    if (existing) {
      setSaved(existing);
      setName(guest?.name ?? existing.name);
      setChoice(existing.choice);
      if (existing.attendingCount > 0) setGuests(Math.min(maxSeats, existing.attendingCount));
      setNote(existing.note ?? "");
    }
    setStatus(closed ? "closed" : existing ? "already" : "form");
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [guest, maxSeats, view.rsvp.deadlineIso, view.slug]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(false), 5000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const errs: FieldErrors = {};
    if (!guest && !name.trim()) errs.name = "Please enter your full name.";
    if (!guest && !normalizePhone(phone)) errs.phone = RSVP_ERROR_COPY.invalid_phone;
    if (!choice) errs.choice = "Please choose whether you can attend.";
    setErrors(errs);
    if (errs.name) return nameRef.current?.focus();
    if (errs.phone) return phoneRef.current?.focus();
    if (errs.choice || !choice) return choiceRef.current?.focus();

    if (preview) {
      setErrors({ form: "This is your preview. Replies open once your invitation is live." });
      return;
    }

    setSending(true);
    const count = choice === "accepts" ? guests : 0;
    const trimmedNote = note.trim() || null;
    const result = guest
      ? await submitPersonalReply({
          slug: view.slug,
          token: guest.token,
          choice,
          count,
          note: trimmedNote,
        })
      : await submitSharedReply({
          slug: view.slug,
          name: name.trim(),
          phone,
          choice,
          count,
          note: trimmedNote,
        });
    setSending(false);

    if (result.ok) {
      setSaved(result.reply);
      if (!guest) rememberReply(view.slug, result.reply);
      setStatus("success");
      return;
    }
    if (result.error === "rsvp_closed") {
      setStatus("closed");
      return;
    }
    if (result.error === "network") {
      setToast(true);
      return;
    }
    const field = FIELD_FOR_ERROR[result.error] ?? "form";
    setErrors({ [field]: RSVP_ERROR_COPY[result.error] });
  };

  /** Back to the form, prefilled. The saved reply stays until a new one succeeds. */
  const changeResponse = () => {
    setErrors({});
    setStatus("form");
  };

  const firstName = (guest?.firstName ?? name.trim().split(/\s+/)[0]) || "friend";

  /* ------------------------------------------------------------ loading -- */
  if (status === "loading") {
    return (
      <section
        className="scene scene-reply scene-reply--loading"
        aria-label="RSVP"
        aria-busy="true"
      >
        <div className="reply-loading">
          <span className="vbtn__spinner" aria-hidden="true" />
          <p className="type-body text-secondary">Checking your reply…</p>
        </div>
      </section>
    );
  }

  /* ------------------------------------------------------------- success -- */
  if (status === "success") {
    const attending = saved?.attendingCount ?? guests;
    const summary =
      (saved?.choice ?? choice) === "accepts"
        ? `Joyfully accepts · ${attending} ${attending === 1 ? "guest" : "guests"}`
        : "Regretfully declines";
    return (
      <section className="scene scene-reply-done" aria-label="Reply received">
        <Sparkles />

        <motion.div
          className="reply-done__card"
          initial="initial"
          whileInView="animate"
          viewport={inView}
          variants={child}
        >
          <span className="reply-done__stitch" aria-hidden="true" />
          <WaxSeal size={72} className="reply-done__seal" />
          <p className="type-overline text-accent">Reply received</p>
          <p className="type-script-gold reply-done__thanks">Thank you, {firstName}</p>
          <p className="type-subheading-italic text-secondary reply-done__line">
            Your reply card is on its way to {view.couple.first} &amp; {view.couple.second}.
          </p>
          <PearlDivider />
          <p className="type-body-strong reply-done__summary">{summary}</p>
        </motion.div>

        <div className="reply-done__actions">
          <button
            type="button"
            className="vbtn vbtn--foil reply-done__cta"
            onClick={() => downloadWeddingIcs(view)}
          >
            Add to calendar
          </button>
          <button type="button" className="vbtn vbtn--white reply-done__cta" onClick={onDetails}>
            View the locations
          </button>
          <button type="button" className="vbtn vbtn--ghost" onClick={changeResponse}>
            Change my reply
          </button>
        </div>
      </section>
    );
  }

  /* ------------------------------------------------------------- already -- */
  if (status === "already" && saved) {
    return (
      <section className="scene scene-reply-done" aria-label="Already responded">
        <motion.div
          className="reply-done__card"
          initial="initial"
          whileInView="animate"
          viewport={inView}
          variants={child}
        >
          <span className="reply-done__stitch" aria-hidden="true" />
          <WaxSeal size={64} className="reply-done__seal" />
          <p className="type-title">You’ve already replied</p>
          <p className="type-body-lg text-secondary reply-done__line">
            {firstName}, we have your reply:{" "}
            <strong>
              {saved.choice === "accepts" ? "Joyfully accepts" : "Regretfully declines"}
              {saved.attendingCount
                ? ` · ${saved.attendingCount} ${saved.attendingCount === 1 ? "guest" : "guests"}`
                : ""}
            </strong>
            .{view.rsvp.byFull ? ` You can update it until ${view.rsvp.byFull}.` : ""}
          </p>
        </motion.div>
        <div className="reply-done__actions">
          <button
            type="button"
            className="vbtn vbtn--white reply-done__cta"
            onClick={changeResponse}
          >
            Update my reply
          </button>
        </div>
      </section>
    );
  }

  /* -------------------------------------------------------------- closed -- */
  if (status === "closed") {
    return (
      <section className="scene scene-reply-done" aria-label="RSVPs closed">
        <motion.div
          className="reply-done__card"
          initial="initial"
          whileInView="animate"
          viewport={inView}
          variants={child}
        >
          <span className="reply-done__stitch" aria-hidden="true" />
          <WaxSeal size={64} className="reply-done__seal" />
          <p className="type-title">RSVPs are now closed</p>
          <p className="type-body-lg text-secondary reply-done__line">
            The couple are finalising numbers with the venue.
            {whatsapp ? " If you need to reach them, message the couple on WhatsApp." : ""}
          </p>
        </motion.div>
        {whatsapp && (
          <div className="reply-done__actions">
            <a
              className="vbtn vbtn--white reply-done__cta"
              href={whatsappLink(whatsapp)}
              target="_blank"
              rel="noreferrer"
            >
              Message on WhatsApp
            </a>
          </div>
        )}
      </section>
    );
  }

  /* ---------------------------------------------------------------- form -- */
  const initial = (name.trim()[0] || "G").toUpperCase();
  const titled = headingsFor(view.template.slug).rsvp;

  return (
    <section className="scene scene-reply" aria-label="RSVP">
      <motion.header
        className="scene-head"
        variants={child}
        initial="initial"
        whileInView="animate"
        viewport={inView}
      >
        {titled ? (
          <>
            <p className="kicker">
              {view.rsvp.by ? `Kindly reply by ${view.rsvp.by}` : "Kindly reply"}
            </p>
            <h1 className="type-display reply-title">{titled.title}</h1>
          </>
        ) : (
          <>
            <p className="kicker">The favour of a reply</p>
            <p className="reply-mark" aria-hidden="true">
              RS<span>VP</span>
            </p>
            {view.rsvp.by && <h1>by {view.rsvp.by}</h1>}
          </>
        )}
      </motion.header>

      <motion.form
        className="reply-card"
        variants={child}
        initial="initial"
        whileInView="animate"
        viewport={inView}
        onSubmit={submit}
        noValidate
      >
        <span className="reply-card__stitch" aria-hidden="true" />
        <Flourish corner="tr" />

        <div className="reply-name">
          <span className="reply-name__initial" aria-hidden="true">
            {initial}
          </span>
          <div className="reply-name__field">
            <label className="visually-hidden" htmlFor="rsvp-name">
              Your full name
            </label>
            <input
              id="rsvp-name"
              ref={nameRef}
              type="text"
              value={name}
              placeholder="Your full name"
              autoComplete="name"
              readOnly={!!guest}
              aria-readonly={guest ? true : undefined}
              aria-required="true"
              aria-invalid={!!errors.name || undefined}
              aria-describedby={errors.name ? "rsvp-name-err" : undefined}
              onChange={(e) => setName(e.target.value)}
            />
            {errors.name && (
              <p className="reply-error type-small" id="rsvp-name-err" role="alert">
                {errors.name}
              </p>
            )}

            {!guest && (
              <>
                <label className="visually-hidden" htmlFor="rsvp-phone">
                  Your phone number
                </label>
                <input
                  id="rsvp-phone"
                  ref={phoneRef}
                  className="reply-name__phone"
                  style={{ marginTop: 12, fontSize: "0.8em" }}
                  type="tel"
                  inputMode="tel"
                  value={phone}
                  placeholder="Phone number"
                  autoComplete="tel"
                  aria-required="true"
                  aria-invalid={!!errors.phone || undefined}
                  aria-describedby={errors.phone ? "rsvp-phone-err" : undefined}
                  onChange={(e) => setPhone(e.target.value)}
                />
                {errors.phone && (
                  <p className="reply-error type-small" id="rsvp-phone-err" role="alert">
                    {errors.phone}
                  </p>
                )}
              </>
            )}
          </div>
        </div>

        <div className="reply-choices" ref={choiceRef} tabIndex={-1}>
          {(
            [
              ["accepts", "Joyfully accepts"],
              ["declines", "Regretfully declines"],
            ] as const
          ).map(([value, label]) => (
            <label key={value} className={`reply-choice${choice === value ? " is-selected" : ""}`}>
              <input
                type="radio"
                name="attending"
                value={value}
                checked={choice === value}
                onChange={() => setChoice(value)}
              />
              <span className="reply-choice__box" aria-hidden="true" />
              <span className="reply-choice__label">{label}</span>
            </label>
          ))}
          {errors.choice && (
            <p className="reply-error type-small" role="alert">
              {errors.choice}
            </p>
          )}
        </div>

        {choice === "accepts" && maxSeats > 1 && (
          <div className="reply-guests">
            <span className="reply-guests__label">Guests</span>
            <div className="reply-stepper" role="group" aria-label="Number of guests">
              <button
                type="button"
                onClick={() => setGuests((g) => Math.max(1, g - 1))}
                disabled={guests <= 1}
                aria-label="Fewer guests"
              >
                −
              </button>
              <output aria-live="polite">{guests}</output>
              <button
                type="button"
                onClick={() => setGuests((g) => Math.min(maxSeats, g + 1))}
                disabled={guests >= maxSeats}
                aria-label="More guests"
              >
                +
              </button>
            </div>
          </div>
        )}

        <div className="reply-note">
          <label className="type-gold-italic" htmlFor="rsvp-note">
            A note for {view.couple.first} <span className="amp">&amp;</span> {view.couple.second}
          </label>
          <textarea
            id="rsvp-note"
            rows={2}
            maxLength={1000}
            placeholder="Write a few words…"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        {errors.form && (
          <p className="reply-error type-small" role="alert">
            {errors.form}
          </p>
        )}

        <button
          type="submit"
          className="vbtn vbtn--foil reply-card__submit"
          disabled={sending}
          aria-busy={sending || undefined}
        >
          {sending && <span className="vbtn__spinner" aria-hidden="true" />}
          <span>{sending ? "Sending…" : "Send my reply"}</span>
        </button>
      </motion.form>

      <div className={`toast${toast ? " is-open" : ""}`} role="alert" aria-live="assertive">
        <span className="toast__dot" aria-hidden="true" />
        <span>{RSVP_ERROR_COPY.network} Nothing you typed has been lost.</span>
      </div>
    </section>
  );
}
