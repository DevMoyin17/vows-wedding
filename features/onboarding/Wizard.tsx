"use client";

import Image from "next/image";
import Link from "next/link";
import { BrandMark } from "@/features/brand/BrandMark";
import { useActionState, useEffect, useMemo, useState } from "react";
import type { CatalogueTemplate } from "@/lib/catalogue";
import type { PackageSlug } from "@/lib/invitation/schema";
import { SCREEN_SIZE } from "@/lib/invitation/screens";
import { galleryScreens } from "@/lib/invitation/templates";
import { slugSchema, suggestSlugs } from "@/lib/onboarding/schema";
import { checkAddress, startInvitation, type AddressStatus, type StartState } from "./actions";

export type PackageInfo = {
  slug: PackageSlug;
  name: string;
  price: string;
  description: string;
  badge?: string;
  features: string[];
};

const RANK: Record<PackageSlug, number> = { essential: 0, signature: 1, luxe: 2 };
const allowed = (t: CatalogueTemplate, p: PackageSlug) => RANK[p] >= RANK[t.minPackage];
const LOOKS: Record<string, string> = {
  royalty: "White satin, gold foil, a classic framed portrait",
  garden: "Sage linen, rose gold and blooms, an arched portrait",
  lace: "Blush, pearls and lace, an oval portrait on a lace card",
  coast: "Sea-glass washes and silver, a polaroid with a stamp",
  terracotta: "Warm ivory and terracotta, an arched portrait",
  velvet: "Wine velvet and gold, an oval portrait in a gold ring",
  midnight: "A magazine cover in midnight navy and gold",
};

const STEPS = ["Package", "Design", "Details"] as const;
const EMPTY: StartState = {};

// ------------------------------------------------------------------ frame --

function Steps({ current }: { current: number }) {
  return (
    <ol className="flex items-center gap-2 text-xs font-semibold tracking-wide uppercase sm:gap-3">
      {STEPS.map((label, i) => (
        <li key={label} className="flex items-center gap-2 sm:gap-3">
          <span
            className={`grid size-6 place-items-center rounded-full text-[11px] ${
              i < current
                ? "bg-wine text-paper"
                : i === current
                  ? "border-2 border-wine text-wine"
                  : "border border-ink/20 text-muted"
            }`}
            aria-hidden="true"
          >
            {i < current ? "✓" : i + 1}
          </span>
          <span
            className={i === current ? "text-ink" : "hidden text-muted sm:inline"}
            aria-current={i === current ? "step" : undefined}
          >
            {label}
          </span>
          {i < STEPS.length - 1 && <span className="h-px w-4 bg-ink/20 sm:w-8" aria-hidden />}
        </li>
      ))}
    </ol>
  );
}

function Footer({ onBack, children }: { onBack?: () => void; children: React.ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-5 mt-10 border-t border-ink/10 bg-cream/95 px-5 py-4 backdrop-blur sm:-mx-8 sm:px-8">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="rounded-full px-4 py-3 text-sm font-semibold text-muted hover:text-ink"
          >
            ← Back
          </button>
        ) : (
          <span />
        )}
        {children}
      </div>
    </div>
  );
}

const primary =
  "inline-flex items-center justify-center gap-2 rounded-full bg-wine px-7 py-3.5 text-[15px] font-semibold text-paper shadow-[0_12px_30px_rgba(163,38,62,0.25)] transition hover:bg-wine-dark disabled:cursor-not-allowed disabled:opacity-50";

// ------------------------------------------------------------------ steps --

const galleryAlt = (pkg: PackageSlug) =>
  pkg === "essential"
    ? (["the invitation card", "save the date"] as const)
    : pkg === "signature"
      ? (["the animated card opening", "the invitation card"] as const)
      : (["the 3D envelope opening", "the invitation card"] as const);

function TemplateStep({
  templates,
  pkg,
  selected,
  onSelect,
}: {
  templates: CatalogueTemplate[];
  /** each design is shown the way this package opens it */
  pkg: PackageSlug;
  selected: string | null;
  onSelect: (slug: CatalogueTemplate["slug"]) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Designs"
      className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
    >
      {templates.map((t, i) => {
        const on = selected === t.slug;
        return (
          <div
            key={t.slug}
            className={`overflow-hidden rounded-3xl border bg-paper transition ${
              on
                ? "border-wine shadow-[0_24px_60px_rgba(163,38,62,0.18)] ring-2 ring-wine"
                : "border-ink/10 hover:border-ink/25 hover:shadow-[0_18px_40px_rgba(47,14,29,0.08)]"
            }`}
          >
            <button
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onSelect(t.slug)}
              className="group block w-full text-left"
            >
              <div className="relative flex h-72 items-end justify-center gap-3 overflow-hidden bg-gradient-to-b from-blush/40 to-cream px-6 pt-8">
                {galleryScreens(t, pkg).map((src, j) => (
                  <div
                    key={src}
                    className={`@container w-[44%] shrink-0 translate-y-10 transition duration-500 group-hover:translate-y-6 ${
                      j === 0 ? "-rotate-3" : "rotate-3"
                    }`}
                  >
                    <div className="relative rounded-[14.5cqw] bg-[#0a0a0b] p-[2.5cqw] shadow-[0_0_0_0.9cqw_#5b5a5f,0_18px_36px_rgba(47,14,29,0.25)]">
                      <span
                        aria-hidden="true"
                        className="absolute top-[4.6cqw] left-1/2 z-10 h-[8cqw] w-[29cqw] -translate-x-1/2 rounded-full bg-black"
                      />
                      <Image
                        src={src}
                        alt={`${t.name}: ${galleryAlt(pkg)[j]}`}
                        width={SCREEN_SIZE.width}
                        height={SCREEN_SIZE.height}
                        sizes="(min-width: 1024px) 140px, 40vw"
                        className="aspect-[440/956] rounded-[12cqw] object-cover object-top"
                        preload={i === 0}
                      />
                    </div>
                  </div>
                ))}
                {on && (
                  <span className="absolute top-4 right-4 grid size-8 place-items-center rounded-full bg-wine text-sm text-paper">
                    ✓
                  </span>
                )}
              </div>
              <div className="px-5 pt-5">
                <p className="font-display text-2xl text-ink">{t.name}</p>
                <p className="mt-1 text-sm text-muted">{LOOKS[t.slug]}</p>
              </div>
            </button>
            <div className="px-5 pt-3 pb-5">
              <a
                href={`/designs/${t.slug}/${pkg}`}
                target="_blank"
                rel="noopener"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-wine underline-offset-4 hover:underline"
              >
                Preview {t.name} <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function PackageStep({
  packages,
  templates,
  selected,
  onSelect,
}: {
  packages: PackageInfo[];
  templates: CatalogueTemplate[];
  selected: PackageSlug | null;
  onSelect: (p: PackageSlug) => void;
}) {
  return (
    <div role="radiogroup" aria-label="Packages" className="grid gap-5 lg:grid-cols-3">
      {packages.map((p) => {
        const on = selected === p.slug;
        const designs = templates.filter((t) => allowed(t, p.slug));
        return (
          <button
            key={p.slug}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onSelect(p.slug)}
            className={`relative flex flex-col rounded-3xl border bg-paper p-6 text-left transition ${
              on
                ? "border-wine shadow-[0_24px_60px_rgba(163,38,62,0.16)] ring-2 ring-wine"
                : "border-ink/10 hover:border-ink/25"
            }`}
          >
            {p.badge && (
              <span className="absolute -top-3 left-6 rounded-full bg-wine px-3 py-1 text-[10px] font-bold tracking-[0.16em] text-paper uppercase">
                {p.badge}
              </span>
            )}
            <div className="flex items-baseline justify-between gap-3">
              <p className="font-display text-3xl text-ink">{p.name}</p>
              <p className="font-display text-2xl text-ink">{p.price}</p>
            </div>
            <p className="mt-1 text-sm text-muted">{p.description}</p>
            <p className="mt-4 text-xs font-semibold tracking-[0.16em] text-wine uppercase">
              {designs.length === templates.length
                ? `All ${designs.length} designs`
                : `${designs.length} designs`}
            </p>
            <p className="mt-1 text-sm text-ink">{designs.map((t) => t.name).join(" · ")}</p>
            <p className="mt-2 text-sm text-muted">
              {p.slug === "luxe"
                ? "Opens with a full-screen 3D envelope, sealed with your monogram."
                : p.slug === "signature"
                  ? "Opens with an animated card, sealed with your initials."
                  : "Opens straight onto your invitation."}
            </p>
            <ul className="mt-5 space-y-2 border-t border-ink/10 pt-5 text-sm text-ink">
              {p.features.map((f) => (
                <li key={f} className="flex gap-2">
                  <span className="text-gold">✓</span>
                  {f}
                </li>
              ))}
            </ul>
          </button>
        );
      })}
    </div>
  );
}

const STATUS_COPY: Record<AddressStatus, { text: string; tone: string }> = {
  available: { text: "Available", tone: "text-emerald-700" },
  taken: { text: "Taken. Try another or pick a suggestion.", tone: "text-wine-dark" },
  reserved: { text: "Reserved. Try another.", tone: "text-wine-dark" },
  invalid: { text: "3–40 letters, numbers and single hyphens.", tone: "text-wine-dark" },
  error: { text: "Couldn't check right now.", tone: "text-muted" },
};

function Field({
  label,
  error,
  children,
  hint,
}: {
  label: string;
  error?: string;
  hint?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-ink">{label}</span>
      <span className="mt-1.5 block">{children}</span>
      {error ? (
        <span className="mt-1.5 block text-sm text-wine-dark">{error}</span>
      ) : hint ? (
        <span className="mt-1.5 block text-sm text-muted">{hint}</span>
      ) : null}
    </label>
  );
}

const input =
  "block w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-base text-ink shadow-sm outline-none transition focus:border-wine focus:ring-4 focus:ring-wine/10 aria-invalid:border-wine/60";

// ----------------------------------------------------------------- wizard --

const PACKAGE_RANK: Record<PackageSlug, number> = { essential: 0, signature: 1, luxe: 2 };

export function Wizard({
  templates,
  packages,
  initialTemplate,
  initialPackage,
  signedIn,
  address,
}: {
  templates: CatalogueTemplate[];
  packages: PackageInfo[];
  initialTemplate?: string;
  initialPackage?: string;
  signedIn: boolean;
  /** How an address is written: prefix + slug + suffix. */
  address: { prefix: string; suffix: string };
}) {
  const startTemplate = templates.find((t) => t.slug === initialTemplate) ?? null;
  // a design picked on the landing page preselects the lowest package that has it
  const startPackage =
    packages.find((p) => p.slug === initialPackage)?.slug ?? startTemplate?.minPackage ?? null;

  // a package chosen on the landing page is already decided: start at the design
  const chosenPackage = packages.some((p) => p.slug === initialPackage);
  const designFits =
    startTemplate !== null &&
    startPackage !== null &&
    PACKAGE_RANK[startPackage] >= PACKAGE_RANK[startTemplate.minPackage];
  const [step, setStep] = useState(chosenPackage ? (designFits ? 2 : 1) : 0);
  const [templateSlug, setTemplateSlug] = useState<string | null>(startTemplate?.slug ?? null);
  const [pkg, setPkg] = useState<PackageSlug | null>(startPackage);
  const [first, setFirst] = useState("");
  const [second, setSecond] = useState("");
  const [date, setDate] = useState("");
  const [noDate, setNoDate] = useState(false);
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [checked, setChecked] = useState<{ slug: string; status: AddressStatus } | null>(null);
  const [state, action, pending] = useActionState(startInvitation, EMPTY);

  const template = templates.find((t) => t.slug === templateSlug) ?? null;
  const packageInfo = packages.find((p) => p.slug === pkg) ?? null;
  const suggestions = useMemo(
    () => suggestSlugs(first, second, noDate ? "" : date),
    [first, second, date, noDate],
  );

  // the address follows the names until the couple types their own
  const shownSlug = slugEdited ? slug : (suggestions[0] ?? "");

  const valid = Boolean(shownSlug) && slugSchema.safeParse(shownSlug).success;
  const status: AddressStatus | "checking" | null = !shownSlug
    ? null
    : !valid
      ? "invalid"
      : checked?.slug === shownSlug
        ? checked.status
        : "checking";

  // live availability, debounced
  useEffect(() => {
    if (!valid) return;
    let live = true;
    const timer = setTimeout(async () => {
      const result = await checkAddress(shownSlug);
      if (live) setChecked({ slug: shownSlug, status: result });
    }, 400);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [shownSlug, valid]);

  /** The package decides which designs are shown; a design it no longer includes is cleared. */
  function choosePackage(p: PackageSlug) {
    setPkg(p);
    const t = templates.find((x) => x.slug === templateSlug);
    if (t && !allowed(t, p)) setTemplateSlug(null);
  }
  const shownTemplates = pkg ? templates.filter((t) => allowed(t, pkg)) : [];

  function pickSuggestion(s: string) {
    setSlug(s);
    setSlugEdited(true);
  }

  const titles = [
    {
      title: "Choose your package",
      lede: "Your package decides your sections, your opening and which designs you can choose. Pay only when you go live; upgrade any time.",
    },
    {
      title: "Choose your design",
      lede: `The ${packageInfo?.name ?? ""} designs. You can switch between them while you edit.`,
    },
    {
      title: "Tell us about you",
      lede: "Just the basics. You'll add everything else, section by section, in your dashboard.",
    },
  ][step]!;

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-ink/10 bg-paper/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link
            href="/"
            className="inline-flex items-center font-display text-2xl tracking-[0.3em] text-ink"
          >
            <BrandMark size={30} className="mr-2.5" />
            VOWS<span className="text-wine">.</span>
          </Link>
          <Steps current={step} />
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-5 pt-10 sm:px-8 sm:pt-14">
        <h1 className="font-display text-4xl leading-tight font-medium text-ink sm:text-5xl">
          {titles.title}
        </h1>
        <p className="mt-2 max-w-xl text-base leading-relaxed text-muted">{titles.lede}</p>

        <div className="mt-8">
          {step === 0 && (
            <>
              <PackageStep
                packages={packages}
                templates={templates}
                selected={pkg}
                onSelect={choosePackage}
              />
              <Footer>
                <button
                  type="button"
                  className={primary}
                  disabled={!pkg}
                  onClick={() => setStep(1)}
                >
                  Continue
                </button>
              </Footer>
            </>
          )}

          {step === 1 && pkg && (
            <>
              <TemplateStep
                templates={shownTemplates}
                pkg={pkg}
                selected={templateSlug}
                onSelect={setTemplateSlug}
              />
              <Footer onBack={() => setStep(0)}>
                <button
                  type="button"
                  className={primary}
                  disabled={!template || !allowed(template, pkg)}
                  onClick={() => setStep(2)}
                >
                  Continue
                </button>
              </Footer>
            </>
          )}

          {step === 2 && template && packageInfo && (
            <form action={action} noValidate>
              <input type="hidden" name="template" value={template.slug} />
              <input type="hidden" name="package" value={packageInfo.slug} />
              <input type="hidden" name="slug" value={shownSlug} />
              <input type="hidden" name="date" value={noDate ? "" : date} />

              <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
                <div className="space-y-6">
                  {state.error && (
                    <p
                      role="alert"
                      className="rounded-xl border border-wine/25 bg-wine/5 px-4 py-3 text-sm text-wine-dark"
                    >
                      {state.error}
                    </p>
                  )}
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Your first name" error={state.fields?.first}>
                      <input
                        name="first"
                        className={input}
                        value={first}
                        onChange={(e) => setFirst(e.target.value)}
                        autoComplete="given-name"
                        aria-invalid={state.fields?.first ? true : undefined}
                        autoFocus
                      />
                    </Field>
                    <Field label="Your partner's first name" error={state.fields?.second}>
                      <input
                        name="second"
                        className={input}
                        value={second}
                        onChange={(e) => setSecond(e.target.value)}
                        autoComplete="off"
                        aria-invalid={state.fields?.second ? true : undefined}
                      />
                    </Field>
                  </div>

                  <Field label="Wedding date" error={state.fields?.date}>
                    <input
                      type="date"
                      className={`${input} disabled:opacity-50`}
                      value={noDate ? "" : date}
                      onChange={(e) => setDate(e.target.value)}
                      disabled={noDate}
                      aria-invalid={state.fields?.date ? true : undefined}
                    />
                  </Field>
                  <label className="-mt-3 flex items-center gap-2 text-sm text-muted">
                    <input
                      type="checkbox"
                      checked={noDate}
                      onChange={(e) => setNoDate(e.target.checked)}
                      className="size-4 accent-wine"
                    />
                    We haven&apos;t set a date yet
                  </label>

                  <Field
                    label="Your invitation's address"
                    error={state.fields?.slug}
                    hint="The link you share with your guests. You can change it until your invitation goes live."
                  >
                    <span className="flex items-stretch overflow-hidden rounded-xl border border-ink/15 bg-paper shadow-sm focus-within:border-wine focus-within:ring-4 focus-within:ring-wine/10">
                      {address.prefix && (
                        <span className="flex items-center bg-ink/5 px-3 text-sm text-muted">
                          {address.prefix}
                        </span>
                      )}
                      <input
                        className="min-w-0 flex-1 bg-transparent px-3 py-3 text-base text-ink outline-none"
                        value={shownSlug}
                        onChange={(e) => {
                          setSlugEdited(true);
                          // tidy as they type, but let a hyphen stand while the next word comes
                          setSlug(
                            e.target.value
                              .toLowerCase()
                              .replace(/[^a-z0-9-]+/g, "-")
                              .replace(/-{2,}/g, "-")
                              .replace(/^-/, "")
                              .slice(0, 40),
                          );
                        }}
                        placeholder="ada-and-tobi"
                        aria-describedby="address-status"
                        autoCapitalize="none"
                        spellCheck={false}
                      />
                      {address.suffix && (
                        <span className="flex items-center bg-ink/5 px-3 text-sm text-muted">
                          {address.suffix}
                        </span>
                      )}
                    </span>
                  </Field>
                  <p id="address-status" className="-mt-4 text-sm" aria-live="polite">
                    {status === "checking" ? (
                      <span className="text-muted">Checking…</span>
                    ) : status ? (
                      <span className={STATUS_COPY[status].tone}>{STATUS_COPY[status].text}</span>
                    ) : null}
                  </p>

                  {(state.suggestions?.length || (status && status !== "available")) &&
                    suggestions.length > 0 && (
                      <div className="-mt-2 flex flex-wrap gap-2">
                        {(state.suggestions?.length ? state.suggestions : suggestions)
                          .filter((s) => s !== shownSlug)
                          .slice(0, 4)
                          .map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => pickSuggestion(s)}
                              className="rounded-full border border-ink/15 bg-paper px-3 py-1.5 text-sm text-ink hover:border-wine hover:text-wine"
                            >
                              {s}
                            </button>
                          ))}
                      </div>
                    )}
                </div>

                <aside className="h-fit rounded-3xl border border-ink/10 bg-paper p-6 lg:sticky lg:top-6">
                  <p className="text-xs font-semibold tracking-[0.2em] text-wine uppercase">
                    Your invitation
                  </p>
                  <p className="mt-3 font-display text-3xl text-ink">
                    {first || "You"} <span className="text-wine">&amp;</span> {second || "yours"}
                  </p>
                  <dl className="mt-5 space-y-3 border-t border-ink/10 pt-5 text-sm">
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted">Design</dt>
                      <dd className="text-ink">{template.name}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted">Package</dt>
                      <dd className="text-ink">
                        {packageInfo.name} · {packageInfo.price}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted">Address</dt>
                      <dd className="min-w-0 text-right break-all text-ink">
                        {address.prefix}
                        {shownSlug || "your-names"}
                        {address.suffix}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted">Pay</dt>
                      <dd className="text-ink">When you go live</dd>
                    </div>
                  </dl>
                </aside>
              </div>

              <Footer onBack={() => setStep(1)}>
                <div className="flex flex-col items-end gap-1">
                  <button
                    type="submit"
                    className={primary}
                    disabled={pending || status === "checking" || !first.trim() || !second.trim()}
                  >
                    {pending && (
                      <span className="size-4 animate-spin rounded-full border-2 border-paper/40 border-t-paper" />
                    )}
                    {signedIn ? "Create my invitation" : "Continue"}
                  </button>
                  {!signedIn && (
                    <span className="text-xs text-muted">Next: create your free account</span>
                  )}
                </div>
              </Footer>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
