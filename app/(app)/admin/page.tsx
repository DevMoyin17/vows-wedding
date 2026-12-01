import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardHeader, HeaderSkeleton } from "@/features/dashboard/DashboardShell";
import { requireAdmin } from "@/lib/auth/user";

export const metadata: Metadata = { title: "Admin" };

// Placeholder: the admin dashboard is step 13 of docs/self-serve-plan.md.
async function Admin() {
  const user = await requireAdmin();
  return (
    <>
      <DashboardHeader user={user} />
      <main className="grid min-h-[70dvh] place-items-center p-6">
        <div className="text-center">
          <h1 className="font-display text-5xl text-plum">VOWS Admin</h1>
          <p className="mt-2 text-muted">Customers, invitations, payments and prices come later.</p>
        </div>
      </main>
    </>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<HeaderSkeleton />}>
      <Admin />
    </Suspense>
  );
}
