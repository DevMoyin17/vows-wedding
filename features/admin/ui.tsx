import Link from "next/link";

export const PACKAGE_NAMES: Record<string, string> = {
  essential: "Essential",
  signature: "Signature",
  luxe: "Luxe",
};

export function when(iso: string | null | undefined, withTime = true): string {
  if (!iso) return "Not yet";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
    timeZone: "Africa/Lagos",
  }).format(new Date(iso));
}

const TONES: Record<string, string> = {
  published: "bg-[#e3f1e7] text-[#1f6b3d]",
  paid: "bg-[#e3f1e7] text-[#1f6b3d]",
  admin: "bg-wine/10 text-wine",
  draft: "bg-ink/5 text-muted",
  pending: "bg-[#fbf1dc] text-[#8a5a10]",
  archived: "bg-ink/10 text-ink",
  refunded: "bg-[#f3e3ea] text-[#8f2647]",
  failed: "bg-[#f3e3ea] text-[#8f2647]",
  cancelled: "bg-ink/5 text-muted",
};

const LABELS: Record<string, string> = { published: "Live" };

export function Badge({ value }: { value: string }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
        TONES[value] ?? "bg-ink/5 text-ink"
      }`}
    >
      {LABELS[value] ?? value}
    </span>
  );
}

export function Card({
  title,
  children,
  className = "",
}: {
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-2xl border border-ink/10 bg-paper p-5 ${className}`}>
      {title && <h2 className="mb-3 font-display text-2xl text-ink">{title}</h2>}
      {children}
    </section>
  );
}

export function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl border border-ink/10 bg-paper p-4">
      <p className="font-display text-3xl text-ink [font-variant-numeric:lining-nums_tabular-nums]">
        {value}
      </p>
      <p className="mt-0.5 text-sm text-muted">{label}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

/** A scrollable table with a header row. */
export function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-ink/10 bg-paper">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="border-b border-ink/10 text-xs uppercase tracking-wider text-muted">
          <tr>
            {head.map((h) => (
              <th key={h} className="px-4 py-3 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-ink/10">{children}</tbody>
      </table>
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-2xl border border-dashed border-ink/20 p-8 text-center text-sm text-muted">
      {children}
    </p>
  );
}

/** Filter chips that keep the other query values. */
export function Chips({
  base,
  name,
  value,
  options,
  keep = {},
}: {
  base: string;
  name: string;
  value: string;
  options: [string, string][];
  keep?: Record<string, string>;
}) {
  return (
    <div className="flex flex-wrap gap-2 text-sm">
      {options.map(([v, label]) => {
        const params = new URLSearchParams({ ...keep, ...(v ? { [name]: v } : {}) });
        for (const [k, x] of [...params]) if (!x) params.delete(k);
        const qs = params.toString();
        return (
          <Link
            key={v || "all"}
            href={qs ? `${base}?${qs}` : base}
            aria-current={v === value ? "page" : undefined}
            className={`rounded-full px-3.5 py-1.5 ${
              v === value ? "bg-wine text-paper" : "border border-ink/15 text-ink hover:bg-ink/5"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </div>
  );
}

export function SearchBox({
  action,
  name = "q",
  value,
  placeholder,
  hidden = {},
}: {
  action: string;
  name?: string;
  value: string;
  placeholder: string;
  hidden?: Record<string, string>;
}) {
  return (
    <form action={action} className="flex gap-2">
      {Object.entries(hidden).map(([k, v]) =>
        v ? <input key={k} type="hidden" name={k} value={v} /> : null,
      )}
      <input
        type="search"
        name={name}
        defaultValue={value}
        placeholder={placeholder}
        aria-label={placeholder}
        className="block w-full rounded-xl border border-ink/15 bg-cream px-4 py-2.5 text-sm text-ink sm:w-80"
      />
      <button
        type="submit"
        className="rounded-full border border-ink/15 px-4 py-2 text-sm font-medium text-ink hover:bg-ink/5"
      >
        Search
      </button>
    </form>
  );
}
