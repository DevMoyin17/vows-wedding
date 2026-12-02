import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminShell } from "@/features/admin/AdminShell";
import { ReleaseButton, ReserveForm } from "@/features/admin/forms";
import { Card } from "@/features/admin/ui";
import { HeaderSkeleton } from "@/features/dashboard/DashboardShell";
import { listReserved } from "@/lib/admin/load";
import { requireAdmin } from "@/lib/auth/user";

export const metadata: Metadata = { title: "Addresses · Admin" };

async function Addresses() {
  const user = await requireAdmin();
  const reserved = await listReserved();
  return (
    <AdminShell
      user={user}
      active="addresses"
      title="Reserved addresses"
      intro="Couples cannot take these names. Hold platform words, brands, or names promised to someone."
    >
      <Card>
        <ReserveForm />
        <ul className="mt-5 grid gap-x-6 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
          {reserved.map((slug) => (
            <li
              key={slug}
              className="flex items-center justify-between border-b border-ink/5 py-2 text-sm"
            >
              <span className="font-mono text-ink">{slug}</span>
              <ReleaseButton slug={slug} />
            </li>
          ))}
        </ul>
      </Card>
    </AdminShell>
  );
}

export default function AddressesPage() {
  return (
    <Suspense fallback={<HeaderSkeleton />}>
      <Addresses />
    </Suspense>
  );
}
