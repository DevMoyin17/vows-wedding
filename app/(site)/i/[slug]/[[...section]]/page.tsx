import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import type { GuestInfo } from "@/features/guest/context";
import { InvitationExperience } from "@/features/guest/InvitationExperience";
import { sceneFromSegment, SLUGS } from "@/features/guest/lib/routes";
import { buildSections, sectionFor } from "@/features/guest/lib/sections";
import { buildInvitationView, type InvitationView } from "@/lib/invitation/view";
import { fetchGuest, fetchInvitation } from "@/lib/supabase/server";

type Props = {
  params: Promise<{ slug: string; section?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/**
 * The published invitation for a slug, shared by every guest. Cached and
 * tagged so an admin edit (phase 2) can refresh it with revalidateTag.
 * Returns null when there is no published invitation or its content is invalid.
 */
async function getInvitationView(slug: string): Promise<InvitationView | null> {
  "use cache";
  cacheTag(`invitation:${slug}`);
  cacheLife("hours");

  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return null;
  const record = await fetchInvitation(slug);
  if (!record) return null;

  const result = buildInvitationView(record);
  if (!result.ok) {
    console.error(`Invitation "${slug}" cannot be rendered (${result.error}):`, result.issues);
    return null;
  }
  return result.view;
}

const guestSchema = z.object({
  name: z.string(),
  seatsAllowed: z.number().int().min(1),
  reply: z
    .object({
      name: z.string(),
      choice: z.enum(["accepts", "declines"]),
      attendingCount: z.number(),
      note: z.string().nullable(),
      updatedAt: z.string(),
    })
    .nullable(),
});

/** The guest behind a personal link. Never cached: every token is a different person. */
async function getGuest(slug: string, token: string): Promise<GuestInfo | null> {
  if (!/^[A-Za-z0-9]{6,64}$/.test(token)) return null;
  const raw = await fetchGuest(slug, token);
  const parsed = guestSchema.safeParse(raw);
  if (!parsed.success) return null;
  const { name, seatsAllowed, reply } = parsed.data;
  return {
    token,
    name,
    firstName: name.trim().split(/\s+/)[0] ?? name,
    seatsAllowed,
    reply,
  };
}

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { slug } = await params;
  const view = await getInvitationView(slug);
  if (!view) return { title: "Invitation not found", robots: { index: false, follow: false } };

  const title = `${view.couple.names} · You are invited`;
  const description = `${view.couple.names} invite you to celebrate their wedding on ${view.dates.long} in ${view.content.city}.`;
  return {
    title: { absolute: title },
    description,
    robots: { index: false, follow: false },
    openGraph: { type: "website", title, description, siteName: "VOWS" },
    twitter: { card: "summary_large_image", title, description },
  };
}

async function InvitationRoute({ params, searchParams }: Props) {
  const { slug, section } = await params;
  const view = await getInvitationView(slug);
  if (!view) notFound();

  // Only /i/<slug> or /i/<slug>/<section> for a section this package includes.
  const segment = section?.[0];
  if ((section?.length ?? 0) > 1) notFound();
  const initialScene = sceneFromSegment(segment);
  if (segment && (initialScene === 1 || segment === SLUGS[1])) notFound();
  if (
    initialScene !== 1 &&
    !sectionFor(buildSections(view.features, view.dates.short), initialScene)
  ) {
    notFound();
  }

  const query = await searchParams;
  const token = typeof query.g === "string" ? query.g.trim() : "";
  const guest = view.features.personalLinks && token ? await getGuest(slug, token) : null;

  return <InvitationExperience view={view} guest={guest} initialScene={initialScene} />;
}

/**
 * /i/<slug> and /i/<slug>/<section>. The URL-dependent work happens inside
 * Suspense so the plain opening page ships as the static shell.
 */
export default function InvitationPage(props: Props) {
  return (
    <Suspense fallback={<main className="opening-page" />}>
      <InvitationRoute {...props} />
    </Suspense>
  );
}
