import { notFound } from "next/navigation";
import type { NextRequest } from "next/server";
import { buildIcs } from "@/lib/invitation/ics";
import { getInvitationView } from "@/lib/invitation/load";

/**
 * GET /i/<slug>/event.ics[?event=<n>]: the wedding as an iCalendar file, for
 * Apple Calendar (and any app that reads .ics). Served inline as
 * text/calendar so iPhone, iPad and Mac offer to add the events instead of
 * saving a file. Every ceremony, or the one at index <n>.
 *
 * Like preview.jpg it stays at /i/<slug>/… (the proxy does not redirect it).
 */
export async function GET(request: NextRequest, ctx: RouteContext<"/i/[slug]/event.ics">) {
  const { slug } = await ctx.params;
  const view = await getInvitationView(slug);
  if (!view) notFound();

  const raw = request.nextUrl.searchParams.get("event");
  const index = raw !== null && /^\d+$/.test(raw) ? Number(raw) : undefined;
  const event = index !== undefined && index < view.events.length ? index : undefined;

  return new Response(buildIcs(view, new Date(), { event }), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="${slug}-wedding.ics"`,
      "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
