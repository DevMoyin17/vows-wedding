import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminShell } from "@/features/admin/AdminShell";
import { Badge, Empty, SearchBox, Table, when } from "@/features/admin/ui";
import { HeaderSkeleton } from "@/features/dashboard/DashboardShell";
import { listCustomers, searchTerm } from "@/lib/admin/load";
import { requireAdmin } from "@/lib/auth/user";

export const metadata: Metadata = { title: "Customers · Admin" };

async function Customers({ searchParams }: PageProps<"/admin/customers">) {
  const user = await requireAdmin();
  const q = searchTerm((await searchParams).q);
  const rows = await listCustomers(q);
  return (
    <AdminShell
      user={user}
      active="customers"
      title="Customers"
      intro="Everyone with an account. Search by email or name."
    >
      <SearchBox action="/admin/customers" value={q} placeholder="Email or name" />
      <div className="mt-5">
        {rows.length === 0 ? (
          <Empty>{q ? "Nobody matches that search." : "No accounts yet."}</Empty>
        ) : (
          <Table head={["Customer", "Role", "Invitations", "Joined"]}>
            {rows.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3">
                  <Link
                    href={`/admin/customers/${c.id}`}
                    className="font-medium text-ink hover:text-wine"
                  >
                    {c.fullName || c.email}
                  </Link>
                  {c.fullName && <p className="text-xs text-muted">{c.email}</p>}
                </td>
                <td className="px-4 py-3">
                  <Badge value={c.role} />
                </td>
                <td className="px-4 py-3">{c.invitations}</td>
                <td className="px-4 py-3 text-muted">{when(c.createdAt, false)}</td>
              </tr>
            ))}
          </Table>
        )}
        {rows.length === 100 && (
          <p className="mt-3 text-sm text-muted">
            Showing the newest 100. Search to narrow it down.
          </p>
        )}
      </div>
    </AdminShell>
  );
}

export default function CustomersPage(props: PageProps<"/admin/customers">) {
  return (
    <Suspense fallback={<HeaderSkeleton />}>
      <Customers {...props} />
    </Suspense>
  );
}
