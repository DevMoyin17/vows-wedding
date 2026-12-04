import type { Metadata } from "next";
import { Suspense } from "react";
import { packages as packageCopy } from "@/features/marketing/content";
import { Wizard, type PackageInfo } from "@/features/onboarding/Wizard";
import { getCurrentUser } from "@/lib/auth/user";
import { formatNaira, getCatalogue } from "@/lib/catalogue";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Create your invitation",
  description:
    "Choose a design and a package, then personalise your invitation. Pay when you go live.",
};

const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

/**
 * How an address is written: <site host>/<slug>, e.g. vows-wedding.vercel.app/ada-and-tobi.
 * Invitations live on the main site while subdomains are not in use, so the
 * address stays path-style even where ROOT_DOMAIN is set.
 */
function addressParts() {
  return { prefix: `${new URL(SITE_URL).host}/`, suffix: "" };
}

async function Onboarding({ searchParams }: PageProps<"/new">) {
  const [catalogue, query, user] = await Promise.all([
    getCatalogue(),
    searchParams,
    getCurrentUser(),
  ]);

  const packages: PackageInfo[] = packageCopy.map((p) => ({
    slug: p.slug,
    name: p.name,
    price: formatNaira(catalogue.prices[p.slug]),
    description: p.description,
    badge: p.badge,
    // the design is chosen separately, the card names the opening itself, and
    // "coming soon" items are not promised here
    features: p.features
      .filter(
        (f) =>
          !f.soon &&
          !/^(\d+ designs|All \d+ designs)/i.test(f.text) &&
          !/^Opens |opening/i.test(f.text),
      )
      .map((f) => f.text),
  }));

  return (
    <Wizard
      templates={catalogue.templates}
      packages={packages}
      initialTemplate={one(query.template)}
      initialPackage={one(query.package)}
      signedIn={Boolean(user)}
      address={addressParts()}
    />
  );
}

function WizardSkeleton() {
  return (
    <div className="min-h-dvh" aria-busy="true">
      <div className="h-16 border-b border-ink/10 bg-paper/80" />
      <div className="mx-auto max-w-5xl px-5 pt-14 sm:px-8">
        <div className="h-12 w-80 max-w-full rounded bg-ink/10" />
        <div className="mt-4 h-5 w-96 max-w-full rounded bg-ink/5" />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-96 rounded-3xl bg-ink/5" />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function NewInvitationPage(props: PageProps<"/new">) {
  return (
    <Suspense fallback={<WizardSkeleton />}>
      <Onboarding {...props} />
    </Suspense>
  );
}
