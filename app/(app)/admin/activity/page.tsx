import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminShell } from "@/features/admin/AdminShell";
import { Empty, Table, when } from "@/features/admin/ui";
import { HeaderSkeleton } from "@/features/dashboard/DashboardShell";
import { listAudit } from "@/lib/admin/load";
import { requireAdmin } from "@/lib/auth/user";

export const metadata: Metadata = { title: "Activity · Admin" };

async function Activity() {
  const user = await requireAdmin();
  const rows = await listAudit({ limit: 300 });
  return (
    <AdminShell
      user={user}
      active="activity"
      title="Activity"
      intro="Every admin change, payment and publish, newest first."
    >
      {rows.length === 0 ? (
        <Empty>Nothing yet.</Empty>
      ) : (
        <Table head={["When", "What", "Who", "Invitation", "Details"]}>
          {rows.map((a) => (
            <tr key={a.id} className="align-top">
              <td className="whitespace-nowrap px-4 py-3 text-muted">{when(a.createdAt)}</td>
              <td className="px-4 py-3 font-medium text-ink">{a.action.replace(/_/g, " ")}</td>
              <td className="px-4 py-3 text-muted">{a.actorEmail ?? "system"}</td>
              <td className="px-4 py-3">
                {a.invitationId ? (
                  <Link
                    href={`/admin/invitations/${a.invitationId}`}
                    className="text-wine hover:underline"
                  >
                    open
                  </Link>
                ) : (
                  "—"
                )}
              </td>
              <td className="max-w-xs break-all px-4 py-3 font-mono text-xs text-muted">
                {a.details ? JSON.stringify(a.details) : ""}
              </td>
            </tr>
          ))}
        </Table>
      )}
    </AdminShell>
  );
}

export default function ActivityPage() {
  return (
    <Suspense fallback={<HeaderSkeleton />}>
      <Activity />
    </Suspense>
  );
}
