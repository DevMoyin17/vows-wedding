import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminShell } from "@/features/admin/AdminShell";
import { Badge, Chips, Empty, PACKAGE_NAMES, SearchBox, Table, when } from "@/features/admin/ui";
import { HeaderSkeleton } from "@/features/dashboard/DashboardShell";
import { listInvitations, searchTerm } from "@/lib/admin/load";
import { requireAdmin } from "@/lib/auth/user";
import { templateFor } from "@/lib/invitation/templates";

export const metadata: Metadata = { title: "Invitations · Admin" };

async function Invitations({ searchParams }: PageProps<"/admin/invitations">) {
  const user = await requireAdmin();
  const query = await searchParams;
  const q = searchTerm(query.q);
  const status = typeof query.status === "string" ? query.status : "";
  const pkg = typeof query.package === "string" ? query.package : "";
  const rows = await listInvitations({ q, status, pkg });

  return (
    <AdminShell user={user} active="invitations" title="Invitations">
      <div className="flex flex-col gap-4">
        <SearchBox
          action="/admin/invitations"
          value={q}
          placeholder="Address, e.g. ada-and-tobi"
          hidden={{ status, package: pkg }}
        />
        <Chips
          base="/admin/invitations"
          name="status"
          value={status}
          keep={{ q, package: pkg }}
          options={[
            ["", "All"],
            ["published", "Live"],
            ["draft", "Drafts"],
            ["archived", "Archived"],
          ]}
        />
        <Chips
          base="/admin/invitations"
          name="package"
          value={pkg}
          keep={{ q, status }}
          options={[
            ["", "Any package"],
            ["essential", "Essential"],
            ["signature", "Signature"],
            ["luxe", "Luxe"],
          ]}
        />
      </div>
      <div className="mt-5">
        {rows.length === 0 ? (
          <Empty>No invitations match.</Empty>
        ) : (
          <Table head={["Address", "Couple", "Package", "Design", "Status", "Created"]}>
            {rows.map((i) => (
              <tr key={i.id}>
                <td className="px-4 py-3">
                  <Link
                    href={`/admin/invitations/${i.id}`}
                    className="font-medium text-ink hover:text-wine"
                  >
                    {i.slug}
                  </Link>
                </td>
                <td className="px-4 py-3 text-muted">
                  {i.ownerId ? (
                    <Link href={`/admin/customers/${i.ownerId}`} className="hover:text-wine">
                      {i.ownerEmail ?? "No email"}
                    </Link>
                  ) : (
                    "No owner"
                  )}
                </td>
                <td className="px-4 py-3">
                  {PACKAGE_NAMES[i.package]}
                  {i.paidPackage ? <span className="text-muted"> · paid</span> : null}
                </td>
                <td className="px-4 py-3">{templateFor(i.template)?.name ?? i.template}</td>
                <td className="px-4 py-3">
                  <Badge value={i.status} />
                </td>
                <td className="px-4 py-3 text-muted">{when(i.createdAt, false)}</td>
              </tr>
            ))}
          </Table>
        )}
      </div>
    </AdminShell>
  );
}

export default function InvitationsPage(props: PageProps<"/admin/invitations">) {
  return (
    <Suspense fallback={<HeaderSkeleton />}>
      <Invitations {...props} />
    </Suspense>
  );
}
