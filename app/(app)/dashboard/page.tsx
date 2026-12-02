import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Alert } from "@/features/auth/forms";
import { DashboardHeader, HeaderSkeleton } from "@/features/dashboard/DashboardShell";
import { requireUser } from "@/lib/auth/user";
import { invitationUrl } from "@/lib/invitation/hosts";
import { sessionClient } from "@/lib/supabase/session";

export const metadata: Metadata = { title: "Your invitations" };

const STATUS: Record<string, string> = {
  draft: "Draft",
  published: "Live",
  archived: "Archived",
};

const PACKAGE: Record<string, string> = {
  essential: "Essential",
  signature: "Signature",
  luxe: "Luxe",
};

async function Dashboard({ searchParams }: PageProps<"/dashboard">) {
  const user = await requireUser("/dashboard");
  const query = await searchParams;

  // row level security returns only this couple's invitations
  const supabase = await sessionClient();
  const { data: invitations, error } = await supabase
    .from("invitations")
    .select("id, slug, status, package, updated_at")
    .eq("owner_id", user.id)
    .order("updated_at", { ascending: false });
  if (error) console.error("Dashboard: invitations failed to load:", error.message);

  const first = user.fullName?.split(" ")[0];

  return (
    <>
      <DashboardHeader user={user} />
      <main className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-14">
        {query.password === "updated" && (
          <div className="mb-8">
            <Alert tone="notice">Your new password is saved.</Alert>
          </div>
        )}
        {typeof query.created === "string" && (
          <div className="mb-8">
            <Alert tone="notice">
              Your invitation <strong className="font-semibold">{query.created}</strong> is ready.
              Next you&apos;ll personalise it section by section; it stays private until you go
              live.
            </Alert>
          </div>
        )}
        {query.draft === "too_many_drafts" && (
          <div className="mb-8">
            <Alert tone="error">
              You already have three unpaid drafts, so we didn&apos;t create another. Finish or
              delete one first.
            </Alert>
          </div>
        )}
        {query.draft === "failed" && (
          <div className="mb-8">
            <Alert tone="error">
              We couldn&apos;t create your invitation.{" "}
              <Link href="/new" className="font-semibold underline underline-offset-4">
                Try again
              </Link>
            </Alert>
          </div>
        )}

        <p className="text-xs font-semibold tracking-[0.24em] text-wine uppercase">Dashboard</p>
        <h1 className="mt-2 font-display text-4xl font-medium text-ink sm:text-5xl">
          {first ? `Welcome, ${first}` : "Welcome"}
        </h1>

        <section className="mt-10" aria-labelledby="invitations-title">
          <h2 id="invitations-title" className="font-display text-2xl text-ink">
            Your invitations
          </h2>

          {invitations && invitations.length > 0 ? (
            <ul className="mt-5 grid gap-4 sm:grid-cols-2">
              {invitations.map((inv) => (
                <li
                  key={inv.id}
                  className="rounded-2xl border border-ink/10 bg-paper p-6 shadow-[0_10px_30px_rgba(47,14,29,0.06)]"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-display text-2xl text-ink">{inv.slug}</p>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        inv.status === "published" ? "bg-wine text-paper" : "bg-ink/5 text-muted"
                      }`}
                    >
                      {STATUS[inv.status] ?? inv.status}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted">{PACKAGE[inv.package] ?? inv.package}</p>
                  <div className="mt-5 flex flex-wrap items-center gap-4">
                    <Link
                      href={`/dashboard/${inv.id}`}
                      className="rounded-full bg-wine px-5 py-2.5 text-sm font-semibold text-paper transition hover:bg-wine-dark"
                    >
                      Edit
                    </Link>
                    {inv.status === "published" && (
                      <a
                        href={invitationUrl(inv.slug)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm font-semibold text-wine underline underline-offset-4"
                      >
                        {invitationUrl(inv.slug).replace(/^https?:\/\//, "")}
                      </a>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-5 rounded-2xl border border-dashed border-ink/20 bg-paper/60 p-10 text-center">
              <p className="font-display text-2xl text-ink">No invitations yet</p>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">
                Choose a template and a package to start your first invitation. Creating and
                previewing are free.
              </p>
              <Link
                href="/new"
                className="mt-6 inline-flex rounded-full bg-wine px-6 py-3 text-sm font-semibold text-paper transition hover:bg-wine-dark"
              >
                Choose a template
              </Link>
            </div>
          )}
        </section>
      </main>
    </>
  );
}

function DashboardSkeleton() {
  return (
    <>
      <HeaderSkeleton />
      <main className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-14" aria-busy="true">
        <div className="h-3 w-24 rounded bg-ink/10" />
        <div className="mt-4 h-10 w-64 rounded bg-ink/10" />
        <div className="mt-12 h-40 rounded-2xl bg-ink/5" />
      </main>
    </>
  );
}

export default function DashboardPage(props: PageProps<"/dashboard">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Dashboard {...props} />
    </Suspense>
  );
}
