import Link from "next/link";
import { DashboardHeader } from "@/features/dashboard/DashboardShell";
import type { CurrentUser } from "@/lib/auth/user";

const NAV = [
  { key: "overview", href: "/admin", label: "Overview" },
  { key: "customers", href: "/admin/customers", label: "Customers" },
  { key: "invitations", href: "/admin/invitations", label: "Invitations" },
  { key: "payments", href: "/admin/payments", label: "Payments" },
  { key: "catalogue", href: "/admin/catalogue", label: "Designs & prices" },
  { key: "addresses", href: "/admin/addresses", label: "Addresses" },
  { key: "activity", href: "/admin/activity", label: "Activity" },
] as const;

export type AdminSection = (typeof NAV)[number]["key"];

/** The admin board's frame: header, section tabs, a wide content column. */
export function AdminShell({
  user,
  active,
  title,
  intro,
  children,
}: {
  user: CurrentUser;
  active: AdminSection;
  title: string;
  intro?: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <DashboardHeader user={user} />
      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-wine">VOWS Admin</p>
        <nav aria-label="Admin" className="-mx-1 mt-3 flex gap-1 overflow-x-auto pb-1">
          {NAV.map((n) => (
            <Link
              key={n.key}
              href={n.href}
              aria-current={n.key === active ? "page" : undefined}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition ${
                n.key === active ? "bg-ink text-paper" : "text-ink hover:bg-ink/5"
              }`}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <h1 className="mt-6 font-display text-4xl font-medium text-ink sm:text-5xl">{title}</h1>
        {intro && <p className="mt-2 max-w-2xl text-base text-muted">{intro}</p>}
        <div className="mt-8">{children}</div>
      </div>
    </>
  );
}
