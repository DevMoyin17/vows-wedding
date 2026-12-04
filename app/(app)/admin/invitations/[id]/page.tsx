import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminShell } from "@/features/admin/AdminShell";
import { ExpiryForm, GrantForm, RefundForm, StatusForm } from "@/features/admin/forms";
import { Badge, Card, Empty, PACKAGE_NAMES, Table, when } from "@/features/admin/ui";
import { HeaderSkeleton } from "@/features/dashboard/DashboardShell";
import { getInvitationAdmin } from "@/lib/admin/load";
import { requireAdmin } from "@/lib/auth/user";
import { formatNaira } from "@/lib/catalogue";
import { invitationUrl } from "@/lib/invitation/hosts";
import { templateFor } from "@/lib/invitation/templates";

export const metadata: Metadata = { title: "Invitation · Admin" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

async function InvitationAdmin({ params }: PageProps<"/admin/invitations/[id]">) {
  const user = await requireAdmin();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const data = await getInvitationAdmin(id);
  if (!data) notFound();
  const { invitation: i, orders, audit } = data;
  const address = invitationUrl(i.slug);

  return (
    <AdminShell user={user} active="invitations" title={i.slug}>
      <div className="flex flex-wrap gap-3">
        <Link
          href={`/dashboard/${i.id}`}
          className="rounded-full bg-wine px-5 py-2.5 text-sm font-semibold text-paper hover:bg-wine-dark"
        >
          Open in the editor
        </Link>
        <Link
          href={`/preview/${i.id}`}
          target="_blank"
          className="rounded-full border border-ink/15 px-5 py-2.5 text-sm font-semibold text-ink hover:bg-ink/5"
        >
          Preview the draft
        </Link>
        {i.status === "published" && (
          <a
            href={address}
            target="_blank"
            rel="noreferrer"
            className="rounded-full border border-ink/15 px-5 py-2.5 text-sm font-semibold text-ink hover:bg-ink/5"
          >
            Open the live invitation
          </a>
        )}
      </div>
      <p className="mt-2 text-xs text-muted">
        The editor works on the couple&apos;s behalf; every save is theirs to publish (or yours,
        with “Publish changes”).
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card>
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted">Status</dt>
                <dd>
                  <Badge value={i.status} />
                </dd>
              </div>
              <div>
                <dt className="text-muted">Couple</dt>
                <dd>
                  {i.ownerId ? (
                    <Link
                      href={`/admin/customers/${i.ownerId}`}
                      className="font-medium text-ink hover:text-wine"
                    >
                      {i.ownerEmail}
                    </Link>
                  ) : (
                    "No owner"
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Package</dt>
                <dd>
                  {PACKAGE_NAMES[i.package]} · paid for:{" "}
                  {i.paidPackage ? PACKAGE_NAMES[i.paidPackage] : "nothing yet"}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Design</dt>
                <dd>{templateFor(i.template)?.name ?? i.template}</dd>
              </div>
              <div>
                <dt className="text-muted">Address</dt>
                <dd className="break-all">{address.replace(/^https?:\/\//, "")}</dd>
              </div>
              <div>
                <dt className="text-muted">Created / first live</dt>
                <dd>
                  {when(i.createdAt, false)} / {when(i.publishedAt, false)}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Archives on</dt>
                <dd>{i.expiresAt ? when(i.expiresAt, false) : "Not set"}</dd>
              </div>
              <div>
                <dt className="text-muted">Guests / replies</dt>
                <dd>
                  {data.guests} on the list / {data.replies} replies
                </dd>
              </div>
            </dl>
          </Card>

          <Card title="Payments">
            {orders.length === 0 ? (
              <Empty>No payments for this invitation.</Empty>
            ) : (
              <Table head={["Date", "Package", "Amount", "Status", "Bachs reference", ""]}>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3 text-muted">{when(o.createdAt)}</td>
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
          </Card>

          <Card title="History">
            {audit.length === 0 ? (
              <Empty>No admin or payment events yet.</Empty>
            ) : (
              <ul className="divide-y divide-ink/10 text-sm">
                {audit.map((a) => (
                  <li key={a.id} className="py-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span>
                        <span className="font-medium text-ink">{a.action.replace(/_/g, " ")}</span>{" "}
                        <span className="text-muted">· {a.actorEmail ?? "system"}</span>
                      </span>
                      <span className="text-xs text-muted">{when(a.createdAt)}</span>
                    </div>
                    {a.details && (
                      <p className="mt-1 break-all font-mono text-xs text-muted">
                        {JSON.stringify(a.details)}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Status">
            <StatusForm id={i.id} status={i.status} />
          </Card>
          <Card title="Give a package">
            <p className="mb-3 text-sm text-muted">
              Complimentary, or to fix a payment that did not come through. No charge is made.
            </p>
            <GrantForm id={i.id} current={i.paidPackage} />
          </Card>
          <Card title="Archive date">
            <ExpiryForm id={i.id} current={i.expiresAt} />
          </Card>
        </div>
      </div>
    </AdminShell>
  );
}

export default function InvitationAdminPage(props: PageProps<"/admin/invitations/[id]">) {
  return (
    <Suspense fallback={<HeaderSkeleton />}>
      <InvitationAdmin {...props} />
    </Suspense>
  );
}
