import { LandingPage } from "@/features/marketing/LandingPage";
import { formatNaira, getCatalogue } from "@/lib/catalogue";

/** The landing page. Prices are read from the catalogue (cached; admins change them). */
export default async function HomePage() {
  const { prices } = await getCatalogue();
  return (
    <LandingPage
      prices={{
        essential: formatNaira(prices.essential),
        signature: formatNaira(prices.signature),
        luxe: formatNaira(prices.luxe),
      }}
    />
  );
}
