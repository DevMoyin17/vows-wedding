import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminShell } from "@/features/admin/AdminShell";
import { PriceForm, TemplateForm } from "@/features/admin/forms";
import { Card, PACKAGE_NAMES } from "@/features/admin/ui";
import { HeaderSkeleton } from "@/features/dashboard/DashboardShell";
import { listCatalogue } from "@/lib/admin/load";
import { requireAdmin } from "@/lib/auth/user";

export const metadata: Metadata = { title: "Designs and prices · Admin" };

async function Catalogue() {
  const user = await requireAdmin();
  const { templates, plans } = await listCatalogue();
  const order = ["essential", "signature", "luxe"];
  return (
    <AdminShell
      user={user}
      active="catalogue"
      title="Designs and prices"
      intro="Changes show on the landing page, in onboarding and at checkout straight away. Couples already using a design keep it."
    >
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Card title="Designs">
          <ul className="divide-y divide-ink/10">
            {templates.map((t) => (
              <li key={t.slug} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-medium text-ink">{t.name}</p>
                  <p className="text-xs text-muted">{t.slug}</p>
                </div>
                <TemplateForm slug={t.slug} active={t.active} minPackage={t.minPackage} />
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Prices">
          <ul className="space-y-4">
            {[...plans]
              .sort((a, b) => order.indexOf(a.package) - order.indexOf(b.package))
              .map((p) => (
                <li key={p.package}>
                  <p className="mb-1.5 font-medium text-ink">{PACKAGE_NAMES[p.package]}</p>
                  <PriceForm pkg={p.package} naira={p.priceKobo / 100} />
                </li>
              ))}
          </ul>
          <p className="mt-4 text-xs text-muted">
            Upgrades charge the difference between the new and the paid price.
          </p>
        </Card>
      </div>
    </AdminShell>
  );
}

export default function CataloguePage() {
  return (
    <Suspense fallback={<HeaderSkeleton />}>
      <Catalogue />
    </Suspense>
  );
}
