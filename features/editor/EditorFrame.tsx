import Link from "next/link";
import { DashboardHeader } from "@/features/dashboard/DashboardShell";
import type { CurrentUser } from "@/lib/auth/user";
import type { EditableInvitation } from "@/lib/editor/load";
import {
  packageFor,
  SECTIONS,
  sectionDone,
  sectionUnlocked,
  type SectionKey,
} from "@/lib/editor/sections";
import { templateFor } from "@/lib/invitation/templates";
import { PreviewFrame } from "./ui";

const PACKAGE_NAMES = { essential: "Essential", signature: "Signature", luxe: "Luxe" } as const;

/** The scene each section is seen in, for the live preview. */
export const PREVIEW_SCENE: Record<SectionKey, string> = {
  couple: "the-couple",
  date: "save-the-date",
  events: "wedding-details",
  photos: "the-couple",
  gallery: "photographs",
  music: "",
  rsvp: "rsvp",
  story: "our-story",
  dressCode: "wedding-details",
  messages: "",
  contact: "rsvp",
  design: "the-couple",
};

export function SectionList({ inv, active }: { inv: EditableInvitation; active?: SectionKey }) {
  return (
    <ol className="space-y-1.5">
      {SECTIONS.map((s) => {
        const unlocked = sectionUnlocked(s, inv.package);
        const done = sectionDone(s.key, inv.draft, { rsvpDeadline: inv.rsvpDeadline });
        const isActive = s.key === active;
        return (
          <li key={s.key}>
            <Link
              href={`/dashboard/${inv.id}/${s.key}`}
              aria-current={isActive ? "page" : undefined}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
                isActive ? "bg-wine/10 text-wine" : "text-ink hover:bg-ink/5"
              }`}
            >
              <span
                aria-hidden="true"
                className={`grid size-6 shrink-0 place-items-center rounded-full text-[11px] ${
                  !unlocked
                    ? "bg-ink/5 text-muted"
                    : done
                      ? "bg-wine text-paper"
                      : "border border-ink/20 text-muted"
                }`}
              >
                {!unlocked ? "🔒" : done ? "✓" : ""}
              </span>
              <span className="flex-1">
                <span className="block font-medium">{s.title}</span>
                {!unlocked && s.feature && (
                  <span className="block text-xs text-muted">
                    With {PACKAGE_NAMES[packageFor(s.feature)]}
                  </span>
                )}
              </span>
              {s.required && !done && unlocked && (
                <span className="text-[10px] font-bold tracking-wider text-wine uppercase">
                  Needed
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

type FramePage = "overview" | "guests";

/** The invitation dashboard (go live, link, QR code) and the guest list, above the sections. */
function PageLinks({
  inv,
  page,
  compact,
}: {
  inv: EditableInvitation;
  page?: FramePage;
  compact?: boolean;
}) {
  const links: { key: FramePage; href: string; title: string; hint: string }[] = [
    {
      key: "overview",
      href: `/dashboard/${inv.id}`,
      title: "Dashboard",
      hint: inv.status === "published" ? "Publish, link and QR code" : "Go live, link and QR code",
    },
    {
      key: "guests",
      href: `/dashboard/${inv.id}/guests`,
      title: "Replies & guests",
      hint: "Who is coming",
    },
  ];
  if (compact) {
    return (
      <nav aria-label="Invitation pages" className="mt-4 flex gap-2 lg:hidden">
        {links.map((l) => (
          <Link
            key={l.key}
            href={l.href}
            aria-current={page === l.key ? "page" : undefined}
            className={`rounded-full border px-4 py-2 text-sm font-medium ${
              page === l.key
                ? "border-wine bg-wine text-white"
                : "border-ink/15 bg-paper text-ink hover:border-wine/40"
            }`}
          >
            {l.title}
          </Link>
        ))}
      </nav>
    );
  }
  return (
    <nav aria-label="Invitation pages" className="mb-4 space-y-1.5">
      {links.map((l) => (
        <Link
          key={l.key}
          href={l.href}
          aria-current={page === l.key ? "page" : undefined}
          className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-sm ${
            page === l.key
              ? "border-wine bg-wine/10"
              : "border-ink/10 bg-paper hover:border-wine/40"
          }`}
        >
          <span>
            <span className="block font-medium text-ink">{l.title}</span>
            <span className="block text-xs text-muted">{l.hint}</span>
          </span>
          <span aria-hidden="true">→</span>
        </Link>
      ))}
    </nav>
  );
}

export function EditorFrame({
  user,
  inv,
  active,
  page,
  children,
}: {
  user: CurrentUser;
  inv: EditableInvitation;
  active?: SectionKey;
  /** which invitation page this is, when it is not a section */
  page?: FramePage;
  children: React.ReactNode;
}) {
  const template = templateFor(inv.template);
  const scene = active ? PREVIEW_SCENE[active] : "the-couple";
  return (
    <>
      <DashboardHeader user={user} />
      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
        <nav className="text-sm text-muted" aria-label="Breadcrumb">
          <Link href="/dashboard" className="hover:text-wine">
            Your invitations
          </Link>
          <span className="mx-2">/</span>
          <Link href={`/dashboard/${inv.id}`} className="font-medium text-ink hover:text-wine">
            {inv.slug}
          </Link>
        </nav>
        <p className="mt-2 text-sm text-muted">
          {PACKAGE_NAMES[inv.package]} · {template?.name ?? inv.template} ·{" "}
          {inv.status === "published" ? "Live" : "Draft, private until you go live"}
        </p>
        <PageLinks inv={inv} page={page} compact />

        <div className="mt-6 grid gap-8 lg:grid-cols-[220px_minmax(0,1fr)_300px]">
          <aside className="hidden lg:block">
            <PageLinks inv={inv} page={page} />
            <SectionList inv={inv} active={active} />
          </aside>
          <main className="min-w-0">{children}</main>
          <aside className="hidden lg:block">
            <div className="sticky top-6">
              <PreviewFrame src={`/preview/${inv.id}${scene ? `/${scene}` : ""}`} />
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
