import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminShell } from "@/features/admin/AdminShell";
import { Badge, Card, Empty, PACKAGE_NAMES, Stat, when } from "@/features/admin/ui";
import { HeaderSkeleton } from "@/features/dashboard/DashboardShell";
import { getStats, listAudit, listOrders } from "@/lib/admin/load";
import { requireAdmin } from "@/lib/auth/user";
import { formatNaira } from "@/lib/catalogue";
import { templateFor } from "@/lib/invitation/templates";

export const metadata: Metadata = { title: "Admin" };

function pct(n: number, d: number) {
  return d ? `${Math.round((n / d) * 100)}%` : "No data";
}

/** Sign-ups per week as a small bar chart. */
function Weeks({ weeks }: { weeks: { week: string; n: number }[] }) {
  if (!weeks.length) return <Empty>No sign-ups in the last 12 weeks.</Empty>;
  const max = Math.max(...weeks.map((w) => w.n), 1);
  return (
    <div>
      <div className="flex h-32 items-end gap-1.5" role="img" aria-label="Sign-ups per week">
        {weeks.map((w) => (
          <div key={w.week} className="flex flex-1 flex-col items-center justify-end gap-1">
            <span className="text-[11px] text-muted">{w.n}</span>
            <span
              className="w-full rounded-t-md bg-wine/80"
              style={{ height: `${Math.max((w.n / max) * 100, 4)}%` }}
            />
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted">
        Weeks from {when(weeks[0]?.week, false)} to {when(weeks[weeks.length - 1]?.week, false)}
      </p>
    </div>
  );
}

async function Overview() {
  const user = await requireAdmin();
  const [s, orders, activity] = await Promise.all([
    getStats(),
    listOrders({ status: "paid" }),
    listAudit({ limit: 8 }),
  ]);
  const templates = Object.entries(s.byTemplate).sort((a, b) => b[1] - a[1]);

  return (
    <AdminShell user={user} active="overview" title="Overview">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="Revenue"
          value={formatNaira(s.revenueKobo)}
          hint={`${formatNaira(s.revenue30Kobo)} in 30 days`}
        />
        <Stat
          label="Paid orders"
          value={s.orders}
          hint={`${s.pendingOrders} waiting for payment`}
        />
        <Stat label="Customers" value={s.customers} hint={`${s.customers30} new in 30 days`} />
        <Stat
          label="Draft → paid"
          value={pct(s.paidInvitations, s.invitations)}
          hint={`${s.paidInvitations} of ${s.invitations} invitations`}
        />
        <Stat label="Live" value={s.live} />
        <Stat label="Drafts" value={s.drafts} />
        <Stat label="Archived" value={s.archived} />
        <Stat
          label="Guest replies"
          value={s.replies}
          hint={s.refundedKobo ? `${formatNaira(s.refundedKobo)} refunded` : undefined}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Sign-ups">
          <Weeks weeks={s.signupsByWeek} />
        </Card>
        <Card title="What sells">
          <p className="text-sm font-medium text-ink">Paid invitations by package</p>
          <ul className="mt-2 space-y-1 text-sm">
            {(["essential", "signature", "luxe"] as const).map((p) => (
              <li key={p} className="flex justify-between">
                <span>{PACKAGE_NAMES[p]}</span>
                <span className="text-muted">{s.byPackage[p] ?? 0}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm font-medium text-ink">Designs in use</p>
          <ul className="mt-2 space-y-1 text-sm">
            {templates.map(([slug, n]) => (
              <li key={slug} className="flex justify-between">
                <span>{templateFor(slug)?.name ?? slug}</span>
                <span className="text-muted">{n}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Latest payments">
          {orders.length === 0 ? (
            <Empty>No payments yet.</Empty>
          ) : (
            <ul className="divide-y divide-ink/10 text-sm">
              {orders.slice(0, 8).map((o) => (
                <li key={o.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="min-w-0 truncate">
                    {o.invitationId ? (
                      <Link
                        href={`/admin/invitations/${o.invitationId}`}
                        className="font-medium text-ink hover:text-wine"
                      >
                        {o.slug ?? "invitation"}
                      </Link>
                    ) : (
                      "Deleted invitation"
                    )}{" "}
                    <span className="text-muted">· {PACKAGE_NAMES[o.package]}</span>
                  </span>
                  <span className="whitespace-nowrap">{formatNaira(o.amountKobo)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Recent admin activity">
          {activity.length === 0 ? (
            <Empty>Nothing yet.</Empty>
          ) : (
            <ul className="divide-y divide-ink/10 text-sm">
              {activity.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <span>
                    <Badge value={a.action.replace(/^admin_/, "").replace(/_/g, " ")} />{" "}
                    <span className="text-muted">{a.actorEmail ?? "system"}</span>
                  </span>
                  <span className="text-xs text-muted">{when(a.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
          <Link
            href="/admin/activity"
            className="mt-3 inline-block text-sm font-semibold text-wine"
          >
            All activity →
          </Link>
        </Card>
      </div>
    </AdminShell>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<HeaderSkeleton />}>
      <Overview />
    </Suspense>
  );
}
