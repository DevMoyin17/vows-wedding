import Link from "next/link";
import { BrandMark } from "@/features/brand/BrandMark";
import type { CurrentUser } from "@/lib/auth/user";
import { AccountMenu, type MenuLink } from "./AccountMenu";

/**
 * Top bar of the couple dashboard: brand, then a menu with the open
 * invitation’s dashboard and replies, your invitations, and sign out.
 */
export function DashboardHeader({
  user,
  invitation,
}: {
  user: CurrentUser;
  /** the invitation being edited, if any */
  invitation?: { id: string; live: boolean };
}) {
  const name = user.fullName?.split(" ")[0] || user.email;
  const links: MenuLink[] = [
    ...(invitation
      ? [
          {
            href: `/dashboard/${invitation.id}`,
            title: "Dashboard",
            hint: invitation.live ? "Publish, link and QR code" : "Go live, link and QR code",
          },
          {
            href: `/dashboard/${invitation.id}/guests`,
            title: "Replies & guests",
            hint: "Who is coming",
          },
        ]
      : []),
    { href: "/dashboard", title: "Your invitations" },
    ...(user.role === "admin" ? [{ href: "/admin", title: "Admin" }] : []),
  ];
  return (
    <header className="border-b border-ink/10 bg-paper/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link
          href="/dashboard"
          className="inline-flex items-center font-display text-2xl tracking-[0.3em] text-ink"
        >
          <BrandMark size={30} className="mr-2.5" />
          VOWS<span className="text-wine">.</span>
        </Link>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-muted sm:inline">{name}</span>
          <AccountMenu name={user.email} links={links} />
        </div>
      </div>
    </header>
  );
}

export function HeaderSkeleton() {
  return (
    <header className="border-b border-ink/10 bg-paper/80">
      <div className="mx-auto flex h-16 max-w-5xl items-center px-5 sm:px-8">
        <span className="inline-flex items-center font-display text-2xl tracking-[0.3em] text-ink">
          <BrandMark size={30} className="mr-2.5" />
          VOWS<span className="text-wine">.</span>
        </span>
      </div>
    </header>
  );
}
