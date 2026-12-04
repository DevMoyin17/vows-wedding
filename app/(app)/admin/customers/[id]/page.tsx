import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminShell } from "@/features/admin/AdminShell";
import { RoleForm } from "@/features/admin/forms";
import { Badge, Card, Empty, PACKAGE_NAMES, Table, when } from "@/features/admin/ui";
import { HeaderSkeleton } from "@/features/dashboard/DashboardShell";
import { getCustomer } from "@/lib/admin/load";
import { requireAdmin } from "@/lib/auth/user";
import { formatNaira } from "@/lib/catalogue";

export const metadata: Metadata = { title: "Customer · Admin" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

async function Customer({ params }: PageProps<"/admin/customers/[id]">) {
  const user = await requireAdmin();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const c = await getCustomer(id);
  if (!c) notFound();
  const paid = c.orders.filter((o) => o.status === "paid").reduce((s, o) => s + o.amountKobo, 0);

  return (
    <AdminShell user={user} active="customers" title={c.fullName || c.email}>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Card title="Invitations">
            {c.invitations.length === 0 ? (
              <Empty>No invitations.</Empty>
            ) : (
              <ul className="divide-y divide-ink/10 text-sm">
                {c.invitations.map((i) => (
                  <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <Link
                      href={`/admin/invitations/${i.id}`}
                      className="font-medium text-ink hover:text-wine"
                    >
                      {i.slug}
                    </Link>
                    <span className="flex items-center gap-2 text-muted">
                      {PACKAGE_NAMES[i.package]}
                      {i.paidPackage ? " · paid" : ""} <Badge value={i.status} />
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Payments">
            {c.orders.length === 0 ? (
              <Empty>No payments.</Empty>
            ) : (
              <Table head={["Date", "Invitation", "Package", "Amount", "Status"]}>
                {c.orders.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3 text-muted">{when(o.createdAt)}</td>
                    <td className="px-4 py-3">{o.slug ?? "Deleted invitation"}</td>
                    <td className="px-4 py-3">
                      {PACKAGE_NAMES[o.package]}
                      {o.kind === "upgrade" ? " (upgrade)" : ""}
                    </td>
                    <td className="px-4 py-3">{formatNaira(o.amountKobo)}</td>
                    <td className="px-4 py-3">
                      <Badge value={o.status} />
                    </td>
                  </tr>
                ))}
              </Table>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-muted">Email</dt>
                <dd className="font-medium text-ink">{c.email}</dd>
              </div>
              <div>
                <dt className="text-muted">Joined</dt>
                <dd>{when(c.createdAt)}</dd>
              </div>
              <div>
                <dt className="text-muted">Role</dt>
                <dd>
                  <Badge value={c.role} />
                </dd>
              </div>
              <div>
                <dt className="text-muted">Paid in total</dt>
                <dd>{formatNaira(paid)}</dd>
              </div>
            </dl>
            <a
              href={`mailto:${c.email}`}
              className="mt-4 inline-block rounded-full border border-ink/15 px-4 py-2 text-sm font-medium text-ink hover:bg-ink/5"
            >
              Email them
            </a>
          </Card>
          <Card title="Access">
            {c.id === user.id ? (
              <p className="text-sm text-muted">This is you.</p>
            ) : (
              <RoleForm userId={c.id} role={c.role} />
            )}
          </Card>
        </div>
      </div>
    </AdminShell>
  );
}

export default function CustomerPage(props: PageProps<"/admin/customers/[id]">) {
  return (
    <Suspense fallback={<HeaderSkeleton />}>
      <Customer {...props} />
    </Suspense>
  );
}
