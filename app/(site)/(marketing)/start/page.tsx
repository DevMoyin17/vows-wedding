import type { Metadata } from "next";
import { Suspense } from "react";
import { StartPage } from "@/features/marketing/StartPage";

export const metadata: Metadata = {
  title: "Create your invitation",
  description:
    "Tell us about your wedding and we'll reply on WhatsApp to confirm your design and package.",
};

/** ?template= and ?package= preselect the form (links from the landing page). */
async function StartWithQuery({ searchParams }: PageProps<"/start">) {
  const query = await searchParams;
  const pick = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
  return <StartPage initialTemplate={pick(query.template)} initialPackage={pick(query.package)} />;
}

export default function Page(props: PageProps<"/start">) {
  return (
    <Suspense fallback={<StartPage />}>
      <StartWithQuery {...props} />
    </Suspense>
  );
}
