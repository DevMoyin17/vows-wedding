"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  startTransition,
  useActionState,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  colourFromText,
  colourName,
  COLOUR_CODE_MAX,
  COLOUR_SUGGESTIONS,
} from "@/lib/invitation/theme";
import { saveSection, type SaveState } from "./actions";
import { Field, inputClass, SaveBar, TextArea, useNextStep } from "./ui";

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
  const next = useNextStep();
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const nextRequested = useRef(false);

  // "Next" submits the same save; only a successful save moves on.
  useEffect(() => {
    if (!nextRequested.current) return;
    if (state.error) {
      nextRequested.current = false;
      return;
    }
    if (state.ok && state.savedAt) {
      nextRequested.current = false;
      if (next) router.push(next.href);
    }
  }, [next, router, state]);

  return (
    <form
      ref={formRef}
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
      <SaveBar
        pending={pending}
        ok={state.ok}
        savedAt={state.savedAt}
        error={state.error}
        stamp={state}
        onNext={() => {
          nextRequested.current = true;
          formRef.current?.requestSubmit();
        }}
      />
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

/** Different examples per row so a blank programme reads as a real day. */
const EVENT_EXAMPLES = [
  {
    label: "Church ceremony",
    venue: "Cathedral of St Peter",
    address: "Ikoyi, Lagos",
    fullAddress: "Cathedral of St Peter, Ikoyi, Lagos",
  },
  {
    label: "Reception",
    venue: "The Grand Hall",
    address: "Victoria Island, Lagos",
    fullAddress: "The Grand Hall, Victoria Island, Lagos",
  },
  {
    label: "Traditional wedding",
    venue: "Family compound",
    address: "Ibadan",
    fullAddress: "Family compound, Ibadan",
  },
];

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
          {rows.map(({ key, value: ev }, n) => {
            const example = EVENT_EXAMPLES[n];
            return (
              <fieldset
                key={key}
                className="space-y-4 rounded-2xl border border-ink/10 bg-paper p-5"
              >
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
                  placeholder={example?.label ?? "Another celebration"}
                  required
                />
                <Field
                  label="Venue"
                  name={`events.${key}.venue`}
                  defaultValue={ev.venue}
                  error={e[`events.${n}.venue`]}
                  placeholder={example?.venue ?? "Venue name"}
                  required
                />
                <Field
                  label="Address on the card"
                  name={`events.${key}.address`}
                  defaultValue={ev.address}
                  error={e[`events.${n}.address`]}
                  placeholder={example?.address ?? "City"}
                  required
                />
                <Field
                  label="Full address for maps"
                  name={`events.${key}.fullAddress`}
                  defaultValue={ev.fullAddress}
                  placeholder={example?.fullAddress}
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
            );
          })}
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
            label="Last day guests can reply"
            name="deadline"
            type="date"
            defaultValue={initial.deadline}
            error={e.deadline}
            hint="After this day the RSVP form closes, so you have your final numbers in time for the caterer and seating. Leave it empty to take replies right up to the wedding day."
          />
          <div>
            <label className="block text-sm font-medium text-ink" htmlFor="seatCap">
              Most seats one reply can ask for
            </label>
            <p className="mt-1 text-sm text-muted">
              For guests who reply through your general invitation link: how many people one reply
              can include, themselves too. Guests you add with a personal link get the number of
              seats you set for them.
            </p>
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
              <div className="grid gap-4 sm:grid-cols-[220px_minmax(0,1fr)]">
                <Field
                  label="Moment (small heading)"
                  name={`chapters.${key}.label`}
                  defaultValue={c.label}
                  error={e[`chapters.${n}.label`]}
                  placeholder="The day we met"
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

const HEX_CODE = /^#[0-9a-fA-F]{6}$/;

/**
 * One colour: the browser's colour picker for people who don't know colour
 * codes, and the code itself for people who do. Typing a code updates the
 * picker as soon as it is complete.
 */
/** A colour name the browser knows (all CSS names), as hex; null if unknown. */
function browserColour(name: string): string | null {
  if (typeof document === "undefined" || !/^[a-z ]{3,30}$/i.test(name.trim())) return null;
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#010203";
  ctx.fillStyle = name.trim().replace(/s+/g, "").toLowerCase();
  const out = String(ctx.fillStyle);
  return out !== "#010203" && /^#[0-9a-f]{6}$/i.test(out) ? out.toLowerCase() : null;
}

export function ColourField({
  label,
  value,
  onChange,
  onRemove,
}: {
  label: string;
  value: string;
  onChange: (hex: string) => void;
  onRemove?: () => void;
}) {
  const [text, setText] = useState(value);
  const [shown, setShown] = useState(value);
  if (shown !== value) {
    setShown(value);
    // the picker (or another field) changed the colour: show its code, unless
    // the words typed here already mean that colour
    if (resolve(text) !== value) setText(value);
  }
  const valid = HEX_CODE.test(value);
  const listId = useId();
  const typed = text.trim();
  const understood = !typed || resolve(typed) !== null;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <input
        type="color"
        aria-label={`${label}: colour picker`}
        value={valid ? value : "#000000"}
        onChange={(ev) => onChange(ev.target.value)}
        className="h-11 w-14 shrink-0 cursor-pointer rounded-lg border border-ink/15 bg-paper"
      />
      <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm text-ink">
        <span className="font-medium">{label}</span>
        <input
          type="text"
          inputMode="text"
          spellCheck={false}
          autoComplete="off"
          list={listId}
          value={text}
          placeholder="Emerald or #1F6B4A"
          maxLength={30}
          aria-invalid={!understood || undefined}
          onChange={(ev) => {
            setText(ev.target.value);
            const hex = resolve(ev.target.value);
            if (hex) onChange(hex);
          }}
          className={`${inputClass} max-w-56`}
        />
        <datalist id={listId}>
          {COLOUR_SUGGESTIONS.map((n) => (
            <option key={n} value={n} />
          ))}
        </datalist>
      </label>
      <span className="text-sm text-muted">
        {!understood
          ? "Type a colour name, like emerald, or a code like #1F6B4A"
          : valid
            ? `${colourName(value)} · ${value.toUpperCase()}`
            : null}
      </span>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="text-sm text-wine-dark underline underline-offset-4"
        >
          Remove
        </button>
      )}
    </div>
  );
}

/** A typed colour (code or name) as hex, or null. */
function resolve(text: string): string | null {
  return colourFromText(text) ?? browserColour(text);
}

/** Up to three colours: the couple's colour code for guests and for the invitation. */
function ColourCode({ initial }: { initial: string[] }) {
  const [colours, setColours] = useState(initial.length ? initial : ["#7a5f1e"]);
  const set = (i: number, hex: string) =>
    setColours((all) => all.map((c, j) => (j === i ? hex : c)));
  return (
    <div className="space-y-4 rounded-2xl border border-ink/10 bg-paper p-5">
      <div>
        <p className="text-sm font-medium text-ink">Colour code</p>
        <p className="text-sm text-muted">
          Pick up to {COLOUR_CODE_MAX} colours with the picker, or type a colour name or code.
          Guests see them in your dress code, and your invitation takes them on: the first for
          headings and buttons, the second for the foil and fine lines. Shades are adjusted only
          where text would be hard to read.
        </p>
      </div>
      {colours.map((c, i) => (
        <div key={i}>
          <input type="hidden" name={`palette.${i}.color`} value={c} />
          <ColourField
            label={["First colour", "Second colour", "Third colour"][i] ?? "Colour"}
            value={c}
            onChange={(hex) => set(i, hex)}
            onRemove={
              colours.length > 1
                ? () => setColours((all) => all.filter((_, j) => j !== i))
                : undefined
            }
          />
        </div>
      ))}
      {colours.length < COLOUR_CODE_MAX && (
        <button
          type="button"
          onClick={() => setColours((all) => [...all, "#c9a961"])}
          className="text-sm font-medium text-wine-dark underline underline-offset-4"
        >
          Add a colour
        </button>
      )}
    </div>
  );
}

export function DressCodeForm({
  id,
  initial,
  theme,
}: {
  id: string;
  initial: { eyebrow: string; title: string; intro: string; guide: string; palette: Colour[] };
  /** The invitation's colours now, to start the colour code from when none is saved. */
  theme: { accent: string; metal: string };
}) {
  const start = initial.palette.length
    ? initial.palette.map((c) => c.color)
    : [theme.accent, theme.metal].filter(Boolean);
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
          <ColourCode initial={start} />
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
}: {
  id: string;
  options: DesignOption[];
  current: string;
  swatches: Record<string, SwatchOption[]>;
  theme: { accent: string; metal: string };
  /** Kept for callers; every package may now pick any colour. */
  anyColour?: boolean;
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
              Choose a set, or any colours of your own with the picker or a colour code. You can
              also set your colour code under Dress code.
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
            <div className="mt-4 space-y-4">
              <ColourField
                label="Main colour (headings, buttons)"
                value={accent || sets[0]?.accent || "#7a5f1e"}
                onChange={setAccent}
              />
              <ColourField
                label="Metal (foil, seal, fine lines)"
                value={metal || sets[0]?.metal || "#b8933a"}
                onChange={setMetal}
              />
            </div>
            {(e.accent || e.metal) && (
              <p className="mt-2 text-sm text-wine-dark">{e.accent ?? e.metal}</p>
            )}
          </div>
        </>
      )}
    </SectionForm>
  );
}
