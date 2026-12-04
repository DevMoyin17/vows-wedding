import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminShell } from "@/features/admin/AdminShell";
import { RefundForm } from "@/features/admin/forms";
import { Badge, Chips, Empty, PACKAGE_NAMES, Table, when } from "@/features/admin/ui";
import { HeaderSkeleton } from "@/features/dashboard/DashboardShell";
import { listOrders } from "@/lib/admin/load";
import { requireAdmin } from "@/lib/auth/user";
import { formatNaira } from "@/lib/catalogue";

export const metadata: Metadata = { title: "Payments · Admin" };

async function Payments({ searchParams }: PageProps<"/admin/payments">) {
  const user = await requireAdmin();
  const status = (await searchParams).status;
  const filter = typeof status === "string" ? status : "";
  const rows = await listOrders({ status: filter });
  const total = rows.filter((o) => o.status === "paid").reduce((s, o) => s + o.amountKobo, 0);

  return (
    <AdminShell
      user={user}
      active="payments"
      title="Payments"
      intro="Every Bachs checkout. Refunds are made in the Bachs dashboard, then recorded here."
    >
      <Chips
        base="/admin/payments"
        name="status"
        value={filter}
        options={[
          ["", "All"],
          ["paid", "Paid"],
          ["pending", "Waiting"],
          ["failed", "Failed"],
          ["cancelled", "Cancelled"],
          ["refunded", "Refunded"],
        ]}
      />
      <p className="mt-4 text-sm text-muted">
        {rows.length} order{rows.length === 1 ? "" : "s"} shown · {formatNaira(total)} paid
      </p>
      <div className="mt-3">
        {rows.length === 0 ? (
          <Empty>No orders.</Empty>
        ) : (
          <Table
            head={[
              "Date",
              "Invitation",
              "Customer",
              "Package",
              "Amount",
              "Status",
              "Reference",
              "",
            ]}
          >
            {rows.map((o) => (
              <tr key={o.id}>
                <td className="px-4 py-3 text-muted">{when(o.createdAt)}</td>
                <td className="px-4 py-3">
                  {o.invitationId ? (
                    <Link
                      href={`/admin/invitations/${o.invitationId}`}
                      className="font-medium text-ink hover:text-wine"
                    >
                      {o.slug ?? "invitation"}
                    </Link>
                  ) : (
                    "deleted"
                  )}
                </td>
                <td className="px-4 py-3 text-muted">
                  {o.userId ? (
                    <Link href={`/admin/customers/${o.userId}`} className="hover:text-wine">
                      {o.email ?? "No email"}
                    </Link>
                  ) : (
                    "No account"
                  )}
                </td>
                <td className="px-4 py-3">
                  {PACKAGE_NAMES[o.package]}
                  {o.kind === "upgrade" ? " (upgrade)" : ""}
                </td>
                <td className="px-4 py-3">{formatNaira(o.amountKobo)}</td>
                <td className="px-4 py-3">
                  <Badge value={o.status} />
                </td>
                <td className="px-4 py-3 font-mono text-xs text-muted">
                  {o.providerReference ?? "None"}
                </td>
                <td className="px-4 py-3">
                  {o.status === "paid" && <RefundForm orderId={o.id} />}
                </td>
              </tr>
            ))}
          </Table>
        )}
      </div>
    </AdminShell>
  );
}

export default function PaymentsPage(props: PageProps<"/admin/payments">) {
  return (
    <Suspense fallback={<HeaderSkeleton />}>
      <Payments {...props} />
    </Suspense>
  );
}
