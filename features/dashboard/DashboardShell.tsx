import Link from "next/link";
import { BrandMark } from "@/features/brand/BrandMark";
import { signOut } from "@/features/auth/actions";
import type { CurrentUser } from "@/lib/auth/user";

/** Top bar of the couple dashboard: brand, who is signed in, sign out. */
export function DashboardHeader({ user }: { user: CurrentUser }) {
  const name = user.fullName?.split(" ")[0] || user.email;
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
        <div className="flex items-center gap-4">
          {user.role === "admin" && (
            <Link href="/admin" className="text-sm font-semibold text-wine hover:underline">
              Admin
            </Link>
          )}
          <span className="hidden text-sm text-muted sm:inline">{name}</span>
          <form action={signOut}>
            <button
              type="submit"
              className="rounded-full border border-ink/15 px-4 py-2 text-sm font-medium text-ink transition hover:border-wine hover:text-wine"
            >
              Sign out
            </button>
          </form>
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
