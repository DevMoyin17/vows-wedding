"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { signOut } from "@/features/auth/actions";

export type MenuLink = { href: string; title: string; hint?: string };

/**
 * The dashboard's menu (a hamburger): the invitation's own pages when one is
 * open, your invitations, admin for admins, and signing out.
 */
export function AccountMenu({ name, links }: { name: string; links: MenuLink[] }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const [shownFor, setShownFor] = useState(pathname);
  const root = useRef<HTMLDivElement>(null);
  const menuId = useId();

  // a new page closes the menu
  if (shownFor !== pathname) {
    setShownFor(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((o) => !o)}
        className="grid size-11 place-items-center rounded-full border border-ink/15 text-ink transition hover:border-wine hover:text-wine"
      >
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
          {open ? (
            <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.6" fill="none" />
          ) : (
            <path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" strokeWidth="1.6" fill="none" />
          )}
        </svg>
      </button>

      {open && (
        <div
          id={menuId}
          className="absolute top-full right-0 z-50 mt-2 w-72 overflow-hidden rounded-2xl border border-ink/10 bg-paper shadow-[0_20px_50px_rgba(30,20,20,0.16)]"
        >
          <p className="truncate border-b border-ink/10 px-4 py-3 text-sm text-muted">
            Signed in as <span className="font-medium text-ink">{name}</span>
          </p>
          <nav aria-label="Account" className="py-1.5">
            {links.map((l) => {
              const here = pathname === l.href;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={here ? "page" : undefined}
                  className={`block px-4 py-2.5 text-sm transition hover:bg-cream ${
                    here ? "bg-wine/5" : ""
                  }`}
                >
                  <span className="block font-medium text-ink">{l.title}</span>
                  {l.hint && <span className="block text-xs text-muted">{l.hint}</span>}
                </Link>
              );
            })}
          </nav>
          <form action={signOut} className="border-t border-ink/10 p-1.5">
            <button
              type="submit"
              className="w-full rounded-xl px-2.5 py-2.5 text-left text-sm font-medium text-wine-dark transition hover:bg-cream"
            >
              Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
