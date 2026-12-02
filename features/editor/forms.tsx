"use client";

import Image from "next/image";
import { startTransition, useActionState, useState, type ReactNode } from "react";
import { saveSection, type SaveState } from "./actions";
import { Field, inputClass, SaveBar, TextArea } from "./ui";

const EMPTY: SaveState = {};

/** A section form: posts to saveSection and shows field errors from it. */
function SectionForm({
  id,
  section,
  children,
}: {
  id: string;
  section: string;
  children: (errors: Record<string, string>) => ReactNode;
}) {
  const [state, action, pending] = useActionState(saveSection.bind(null, id, section), EMPTY);
  return (
    <form
      noValidate
      className="space-y-5"
      // submitted by hand rather than with `action`: React resets a form after an
      // action, which would put back the values the page was loaded with
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => action(data));
      }}
    >
      {children(state.fields ?? {})}
      <SaveBar pending={pending} ok={state.ok} savedAt={state.savedAt} error={state.error} />
    </form>
  );
}

/** A list the couple can grow and shrink; each row keeps a stable key. */
function useRows<T>(initial: T[], blank: () => T) {
  const [rows, setRows] = useState(() => initial.map((value, i) => ({ key: i, value })));
  const [next, setNext] = useState(initial.length);
  return {
    rows,
    add: () => {
      setRows((r) => [...r, { key: next, value: blank() }]);
      setNext((n) => n + 1);
    },
    remove: (key: number) => setRows((r) => r.filter((row) => row.key !== key)),
  };
}

const smallButton =
  "rounded-full border border-ink/15 bg-paper px-4 py-2 text-sm font-semibold text-ink transition hover:border-wine hover:text-wine";
const removeButton = "text-sm font-medium text-muted underline underline-offset-4 hover:text-wine";

/* ----------------------------------------------------------------- couple -- */

export function CoupleForm({
  id,
  initial,
}: {
  id: string;
  initial: Record<"first" | "second" | "monogram" | "bride" | "groom" | "requestLine", string>;
}) {
  return (
    <SectionForm id={id} section="couple">
      {(e) => (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              label="First name"
              name="first"
              defaultValue={initial.first}
              error={e.first}
              required
              maxLength={40}
            />
            <Field
              label="Second name"
              name="second"
              defaultValue={initial.second}
              error={e.second}
              required
              maxLength={40}
            />
          </div>
          <Field
            label="Monogram"
            name="monogram"
            defaultValue={initial.monogram}
            error={e.monogram}
            hint="On the wax seal and the closing card. Leave empty to use your initials."
            placeholder="A & T"
            maxLength={12}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              label="Bride's family"
              name="bride"
              defaultValue={initial.bride}
              error={e.bride}
              placeholder="Mr & Mrs Obi"
              maxLength={120}
            />
            <Field
              label="Groom's family"
              name="groom"
              defaultValue={initial.groom}
              error={e.groom}
              placeholder="Chief & Mrs Adeyemi"
              maxLength={120}
            />
          </div>
          <TextArea
            label="The invitation line"
            name="requestLine"
            defaultValue={initial.requestLine}
            error={e.requestLine}
            rows={2}
            maxLength={200}
          />
        </>
      )}
    </SectionForm>
  );
}

/* ------------------------------------------------------------------- date -- */

export function DateForm({
  id,
  initial,
}: {
  id: string;
  initial: Record<"day" | "time" | "city" | "country", string>;
}) {
  return (
    <SectionForm id={id} section="date">
      {(e) => (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              label="Wedding date"
              name="day"
              type="date"
              defaultValue={initial.day}
              error={e.day}
              required
            />
            <Field
              label="Time"
              name="time"
              type="time"
              defaultValue={initial.time || "12:00"}
              error={e.time}
              hint="The countdown counts to this moment (Lagos time)."
            />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              label="City"
              name="city"
              defaultValue={initial.city}
              error={e.city}
              required
              placeholder="Lagos"
            />
            <Field
              label="Country"
              name="country"
              defaultValue={initial.country}
              error={e.country}
              placeholder="Nigeria"
            />
          </div>
        </>
      )}
    </SectionForm>
  );
}

/* ----------------------------------------------------------------- events -- */

type EventRow = Record<
  "label" | "venue" | "address" | "fullAddress" | "day" | "start" | "end",
  string
>;

export function EventsForm({ id, initial }: { id: string; initial: EventRow[] }) {
  const blank = (): EventRow => ({
    label: "",
    venue: "",
    address: "",
    fullAddress: "",
    day: initial[0]?.day ?? "",
    start: "",
    end: "",
  });
  const { rows, add, remove } = useRows(initial.length ? initial : [blank()], blank);
  return (
    <SectionForm id={id} section="events">
      {(e) => (
        <>
          {e.events && <p className="text-sm text-wine-dark">{e.events}</p>}
          {rows.map(({ key, value: ev }, n) => (
            <fieldset key={key} className="space-y-4 rounded-2xl border border-ink/10 bg-paper p-5">
              <div className="flex items-center justify-between">
                <legend className="font-display text-xl text-ink">Event {n + 1}</legend>
                {rows.length > 1 && (
                  <button type="button" className={removeButton} onClick={() => remove(key)}>
                    Remove
                  </button>
                )}
              </div>
              <Field
                label="Name"
                name={`events.${key}.label`}
                defaultValue={ev.label}
                error={e[`events.${n}.label`]}
                placeholder="Church ceremony"
                required
              />
              <Field
                label="Venue"
                name={`events.${key}.venue`}
                defaultValue={ev.venue}
                error={e[`events.${n}.venue`]}
                placeholder="Cathedral of St Peter"
                required
              />
              <Field
                label="Address on the card"
                name={`events.${key}.address`}
                defaultValue={ev.address}
                error={e[`events.${n}.address`]}
                placeholder="Ikoyi, Lagos"
                required
              />
              <Field
                label="Full address for maps"
                name={`events.${key}.fullAddress`}
                defaultValue={ev.fullAddress}
                hint="Used for directions and calendar. Leave empty to use the address above."
              />
              <div className="grid gap-4 sm:grid-cols-3">
                <Field
                  label="Date"
                  name={`events.${key}.day`}
                  type="date"
                  defaultValue={ev.day}
                  error={e[`events.${n}.day`]}
                  required
                />
                <Field
                  label="Starts"
                  name={`events.${key}.start`}
                  type="time"
                  defaultValue={ev.start}
                  error={e[`events.${n}.start`]}
                  required
                />
                <Field
                  label="Ends"
                  name={`events.${key}.end`}
                  type="time"
                  defaultValue={ev.end}
                  error={e[`events.${n}.end`]}
                />
              </div>
            </fieldset>
          ))}
          {rows.length < 10 && (
            <button type="button" className={smallButton} onClick={add}>
              + Add an event
            </button>
          )}
        </>
      )}
    </SectionForm>
  );
}

/* ------------------------------------------------------------------- rsvp -- */

export function RsvpForm({
  id,
  initial,
}: {
  id: string;
  initial: { deadline: string; seatCap: number };
}) {
  return (
    <SectionForm id={id} section="rsvp">
      {(e) => (
        <>
          <Field
            label="Replies close on"
            name="deadline"
            type="date"
            defaultValue={initial.deadline}
            error={e.deadline}
            hint="Leave empty to keep replies open until the day."
          />
          <div>
            <label className="block text-sm font-medium text-ink" htmlFor="seatCap">
              Seats a guest on the shared link may ask for
            </label>
            <select
              id="seatCap"
              name="seatCap"
              defaultValue={String(initial.seatCap)}
              className={`${inputClass} mt-1.5 sm:w-40`}
            >
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
            {e.seatCap && <p className="mt-1.5 text-sm text-wine-dark">{e.seatCap}</p>}
          </div>
        </>
      )}
    </SectionForm>
  );
}

/* ------------------------------------------------------------------ story -- */

type Chapter = { label: string; title: string; text: string; photo: string };

export function StoryForm({
  id,
  initial,
}: {
  id: string;
  initial: { intro: string; chapters: Chapter[] };
}) {
  const blank = (): Chapter => ({ label: "", title: "", text: "", photo: "" });
  const { rows, add, remove } = useRows(
    initial.chapters.length ? initial.chapters : [blank()],
    blank,
  );
  return (
    <SectionForm id={id} section="story">
      {(e) => (
        <>
          <TextArea
            label="A line to begin"
            name="intro"
            defaultValue={initial.intro}
            error={e.intro}
            rows={2}
            maxLength={300}
          />
          {rows.map(({ key, value: c }, n) => (
            <fieldset key={key} className="space-y-4 rounded-2xl border border-ink/10 bg-paper p-5">
              <div className="flex items-center justify-between">
                <legend className="font-display text-xl text-ink">Chapter {n + 1}</legend>
                <button type="button" className={removeButton} onClick={() => remove(key)}>
                  Remove
                </button>
              </div>
              <input type="hidden" name={`chapters.${key}.photo`} value={c.photo} />
              <div className="grid gap-4 sm:grid-cols-[160px_minmax(0,1fr)]">
                <Field
                  label="Label"
                  name={`chapters.${key}.label`}
                  defaultValue={c.label}
                  error={e[`chapters.${n}.label`]}
                  placeholder="2019"
                />
                <Field
                  label="Title"
                  name={`chapters.${key}.title`}
                  defaultValue={c.title}
                  error={e[`chapters.${n}.title`]}
                  placeholder="How we met"
                />
              </div>
              <TextArea
                label="The story"
                name={`chapters.${key}.text`}
                defaultValue={c.text}
                error={e[`chapters.${n}.paragraphs`]}
                rows={6}
                hint="Leave an empty line between paragraphs."
              />
            </fieldset>
          ))}
          {rows.length < 12 && (
            <button type="button" className={smallButton} onClick={add}>
              + Add a chapter
            </button>
          )}
        </>
      )}
    </SectionForm>
  );
}

/* -------------------------------------------------------------- dress code -- */

type Colour = { name: string; color: string };

export function DressCodeForm({
  id,
  initial,
}: {
  id: string;
  initial: { eyebrow: string; title: string; intro: string; guide: string; palette: Colour[] };
}) {
  const { rows, add, remove } = useRows(initial.palette, () => ({ name: "", color: "#c9a961" }));
  return (
    <SectionForm id={id} section="dressCode">
      {(e) => (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              label="Small heading"
              name="eyebrow"
              defaultValue={initial.eyebrow}
              placeholder="Dress code"
            />
            <Field
              label="Title"
              name="title"
              defaultValue={initial.title}
              error={e.title}
              placeholder="Black tie"
              required
            />
          </div>
          <TextArea label="Introduction" name="intro" defaultValue={initial.intro} rows={3} />
          <TextArea label="Guide for guests" name="guide" defaultValue={initial.guide} rows={3} />
          <div>
            <p className="text-sm font-medium text-ink">Your colours</p>
            <div className="mt-2 space-y-3">
              {rows.map(({ key, value: c }) => (
                <div key={key} className="flex items-center gap-3">
                  <input
                    type="color"
                    name={`palette.${key}.color`}
                    defaultValue={c.color}
                    aria-label="Colour"
                    className="h-11 w-14 cursor-pointer rounded-lg border border-ink/15 bg-paper"
                  />
                  <input
                    name={`palette.${key}.name`}
                    defaultValue={c.name}
                    placeholder="Champagne"
                    aria-label="Colour name"
                    className={inputClass}
                  />
                  <button type="button" className={removeButton} onClick={() => remove(key)}>
                    Remove
                  </button>
                </div>
              ))}
            </div>
            {rows.length < 6 && (
              <button type="button" className={`${smallButton} mt-3`} onClick={add}>
                + Add a colour
              </button>
            )}
          </div>
        </>
      )}
    </SectionForm>
  );
}

/* --------------------------------------------------------------- messages -- */

export function MessagesForm({
  id,
  initial,
}: {
  id: string;
  initial: { welcome: string; thankYou: string };
}) {
  return (
    <SectionForm id={id} section="messages">
      {(e) => (
        <>
          <Field
            label="Welcome line"
            name="welcome"
            defaultValue={initial.welcome}
            error={e.welcome}
            placeholder="An invitation awaits you"
            hint="Under your names on the opening page."
            maxLength={80}
          />
          <TextArea
            label="Thank-you note"
            name="thankYou"
            defaultValue={initial.thankYou}
            error={e.thankYou}
            rows={3}
            maxLength={300}
            hint="On the closing card."
          />
        </>
      )}
    </SectionForm>
  );
}

/* ---------------------------------------------------------------- contact -- */

export function ContactForm({ id, initial }: { id: string; initial: { whatsapp: string } }) {
  return (
    <SectionForm id={id} section="contact">
      {(e) => (
        <Field
          label="WhatsApp number"
          name="whatsapp"
          type="tel"
          defaultValue={initial.whatsapp}
          error={e.whatsapp}
          placeholder="0803 123 4567"
          hint="Guests can message this number from the RSVP page. Leave empty to hide it."
        />
      )}
    </SectionForm>
  );
}

/* ----------------------------------------------------------------- design -- */

export type DesignOption = {
  slug: string;
  name: string;
  screen: string;
  allowed: boolean;
  needs: string;
};
export type SwatchOption = { name: string; accent: string; metal: string };

export function DesignForm({
  id,
  options,
  current,
  swatches,
  theme,
  anyColour,
}: {
  id: string;
  options: DesignOption[];
  current: string;
  swatches: Record<string, SwatchOption[]>;
  theme: { accent: string; metal: string };
  /** Luxe: any colour, not only the curated sets. */
  anyColour: boolean;
}) {
  const [template, setTemplate] = useState(current);
  const [accent, setAccent] = useState(theme.accent);
  const [metal, setMetal] = useState(theme.metal);
  const sets = swatches[template] ?? [];

  return (
    <SectionForm id={id} section="design">
      {(e) => (
        <>
          <input type="hidden" name="template" value={template} />
          <input type="hidden" name="accent" value={accent} />
          <input type="hidden" name="metal" value={metal} />

          <div
            role="radiogroup"
            aria-label="Designs"
            className="grid grid-cols-2 gap-4 sm:grid-cols-3"
          >
            {options.map((o) => {
              const on = template === o.slug;
              return (
                <button
                  key={o.slug}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  aria-disabled={!o.allowed}
                  onClick={() => {
                    if (!o.allowed) return;
                    setTemplate(o.slug);
                    setAccent("");
                    setMetal("");
                  }}
                  className={`overflow-hidden rounded-2xl border bg-paper text-left transition ${
                    !o.allowed
                      ? "cursor-not-allowed opacity-50"
                      : on
                        ? "border-wine ring-2 ring-wine"
                        : "border-ink/10 hover:border-ink/25"
                  }`}
                >
                  <div className="relative h-44 overflow-hidden bg-blush/30">
                    <Image
                      src={o.screen}
                      alt=""
                      fill
                      sizes="200px"
                      className="object-cover object-top"
                    />
                  </div>
                  <div className="p-3">
                    <p className="font-display text-lg leading-tight text-ink">{o.name}</p>
                    {!o.allowed && <p className="text-xs text-muted">{o.needs}</p>}
                  </div>
                </button>
              );
            })}
          </div>
          {e.template && <p className="text-sm text-wine-dark">{e.template}</p>}

          <div>
            <p className="text-sm font-medium text-ink">Colours</p>
            <p className="text-sm text-muted">
              {anyColour
                ? "Choose a set, or any colours of your own."
                : "Choose one of the colour sets for this design. Your own colours come with Luxe."}
            </p>
            <div className="mt-3 flex flex-wrap gap-3">
              {sets.map((s, i) => {
                const on =
                  (i === 0 && !accent && !metal) ||
                  (accent.toLowerCase() === s.accent && metal.toLowerCase() === s.metal);
                return (
                  <button
                    key={s.name}
                    type="button"
                    onClick={() => {
                      if (i === 0) {
                        setAccent("");
                        setMetal("");
                      } else {
                        setAccent(s.accent);
                        setMetal(s.metal);
                      }
                    }}
                    className={`flex items-center gap-2 rounded-full border bg-paper py-1.5 pr-4 pl-1.5 text-sm transition ${
                      on ? "border-wine ring-2 ring-wine/30" : "border-ink/15 hover:border-ink/30"
                    }`}
                  >
                    <span className="flex">
                      <span
                        className="size-6 rounded-full border border-white"
                        style={{ background: s.accent }}
                      />
                      <span
                        className="-ml-2 size-6 rounded-full border border-white"
                        style={{ background: s.metal }}
                      />
                    </span>
                    {s.name}
                  </button>
                );
              })}
            </div>
            {anyColour && (
              <div className="mt-4 flex flex-wrap gap-6">
                <label className="flex items-center gap-3 text-sm text-ink">
                  <input
                    type="color"
                    value={accent || sets[0]?.accent || "#7a5f1e"}
                    onChange={(ev) => setAccent(ev.target.value)}
                    className="h-11 w-14 cursor-pointer rounded-lg border border-ink/15 bg-paper"
                  />
                  Accent (headings, buttons)
                </label>
                <label className="flex items-center gap-3 text-sm text-ink">
                  <input
                    type="color"
                    value={metal || sets[0]?.metal || "#b8933a"}
                    onChange={(ev) => setMetal(ev.target.value)}
                    className="h-11 w-14 cursor-pointer rounded-lg border border-ink/15 bg-paper"
                  />
                  Metal (foil, seal, fine lines)
                </label>
              </div>
            )}
            {(e.accent || e.metal) && (
              <p className="mt-2 text-sm text-wine-dark">{e.accent ?? e.metal}</p>
            )}
          </div>
        </>
      )}
    </SectionForm>
  );
}
