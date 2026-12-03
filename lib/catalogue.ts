import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { PackageSlug } from "@/lib/invitation/schema";
import {
  isTemplateSlug,
  TEMPLATES,
  type TemplateScreens,
  type TemplateSlug,
} from "@/lib/invitation/templates";
import { guestApi } from "@/lib/supabase/server";

export type CatalogueTemplate = {
  slug: TemplateSlug;
  /** Name shown to couples (database, editable by admins). */
  name: string;
  minPackage: PackageSlug;
  screens: TemplateScreens;
};

export type Catalogue = {
  /** Templates on sale that this version of the app can draw, in gallery order. */
  templates: CatalogueTemplate[];
  /** Price of each package in kobo. */
  prices: Record<PackageSlug, number>;
};

/**
 * What couples can buy: the templates on sale and the package prices, read
 * from the database (`templates`, `plans`) so admins can change them without
 * a deploy. Cached; an admin change calls revalidateTag("catalogue").
 */
export async function getCatalogue(): Promise<Catalogue> {
  "use cache";
  cacheTag("catalogue");
  cacheLife("hours");

  const db = guestApi();
  const [templates, plans] = await Promise.all([
    db.from("templates").select("slug, name, min_package, sort").order("sort"),
    db.from("plans").select("package, price_kobo"),
  ]);
  if (templates.error) throw new Error(`templates failed to load: ${templates.error.message}`);
  if (plans.error) throw new Error(`plans failed to load: ${plans.error.message}`);

  const prices = Object.fromEntries(plans.data.map((p) => [p.package, p.price_kobo])) as Record<
    PackageSlug,
    number
  >;

  return {
    templates: templates.data
      .filter((t) => isTemplateSlug(t.slug))
      .map((t) => {
        const code = TEMPLATES[t.slug as TemplateSlug];
        return {
          slug: code.slug,
          name: t.name,
          minPackage: t.min_package,
          screens: code.screens,
        };
      }),
    prices,
  };
}

/** ₦10,000 from 1000000 kobo. */
export function formatNaira(kobo: number): string {
  return `₦${(kobo / 100).toLocaleString("en-NG", { maximumFractionDigits: 0 })}`;
}
