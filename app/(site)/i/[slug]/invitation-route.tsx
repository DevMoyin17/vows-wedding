import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import type { GuestInfo } from "@/features/guest/context";
import { InvitationExperience } from "@/features/guest/InvitationExperience";
import { sceneFromSegment } from "@/features/guest/lib/routes";
import { getInvitationView } from "@/lib/invitation/load";
import { sectionExists } from "@/lib/invitation/routing";
import { fetchGuest } from "@/lib/supabase/server";

/**
 * Shared by /i/<slug> (the envelope, page.tsx) and /i/<slug>/<section>
 * ([section]/page.tsx). They are two routes rather than one optional
 * catch-all so that /i/<slug>/opengraph-image resolves to the preview image.
 */
export type InvitationRouteProps = {
  params: Promise<{ slug: string; section?: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  /** "" on the couple's own subdomain (/s/<slug>, rewritten from <slug>.<root>);
   *  "slug" for /<slug> on the main site (/c/<slug>). */
  base?: string | "slug";
};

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

export async function invitationMetadata({
  params,
}: Pick<InvitationRouteProps, "params">): Promise<Metadata> {
  const { slug } = await params;
  const view = await getInvitationView(slug);
  if (!view) return { title: "Invitation not found", robots: { index: false, follow: false } };

  const title = `${view.couple.names} · You are invited`;
  const description = `${view.couple.names} invite you to celebrate their wedding on ${view.dates.long} in ${view.content.city}.`;
  return {
    title: { absolute: title },
    description,
    robots: { index: false, follow: false },
    openGraph: {
      type: "website",
      title,
      description,
      siteName: "VOWS",
      images: [{ url: `/i/${slug}/preview.jpg`, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`/i/${slug}/preview.jpg`],
    },
  };
}

async function InvitationRoute({ params, searchParams, base }: InvitationRouteProps) {
  const { slug, section } = await params;
  const segments = section ? [section] : [];
  const view = await getInvitationView(slug);
  if (!view) notFound();

  // Only /i/<slug> or /i/<slug>/<section> for a section this package includes.
  // proxy.ts already answers these with a real 404; this is the safety net.
  if (!sectionExists(segments, view.package)) notFound();
  const initialScene = sceneFromSegment(section);

  const query = await searchParams;
  const token = typeof query.g === "string" ? query.g.trim() : "";
  const guest = view.features.personalLinks && token ? await getGuest(slug, token) : null;

  return (
    <InvitationExperience
      view={view}
      guest={guest}
      initialScene={initialScene}
      base={base === "slug" ? `/${slug}` : base}
    />
  );
}

/**
 * The URL-dependent work happens inside Suspense so the plain opening page
 * ships as the static shell.
 */
export function InvitationRoutePage(props: InvitationRouteProps) {
  return (
    <Suspense fallback={<main className="opening-page" />}>
      <InvitationRoute {...props} />
    </Suspense>
  );
}
