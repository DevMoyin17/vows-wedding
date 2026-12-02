import type { NextRequest } from "next/server";
import { getEditableInvitation } from "@/lib/editor/load";
import { csvCell } from "@/lib/guests/csv";
import { getGuests, getReplies } from "@/lib/guests/load";
import { featuresFor } from "@/lib/invitation/packages";

/**
 * GET /dashboard/<id>/guests/report: the attendance report (Luxe) as CSV.
 * Every guest on the list with their reply, then replies from the shared link.
 */
export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/dashboard/[id]/guests/report">,
) {
  const { id } = await ctx.params;
  const inv = await getEditableInvitation(id);
  if (!inv || !featuresFor(inv.package).personalLinks) {
    return new Response("Not found", { status: 404 });
  }
  const [guests, replies] = await Promise.all([getGuests(inv.id), getReplies(inv.id)]);
  const byGuest = new Map(replies.filter((r) => r.guestId).map((r) => [r.guestId, r]));

  const rows: (string | number | null)[][] = [
    [
      "Name",
      "Group",
      "Phone",
      "Seats invited",
      "Reply",
      "Seats coming",
      "Note",
      "Replied at",
      "Source",
    ],
  ];
  for (const g of guests) {
    const r = byGuest.get(g.id);
    rows.push([
      g.name,
      g.group,
      g.phone,
      g.seats,
      r
        ? r.choice === "accepts"
          ? "Coming"
          : "Not coming"
        : g.sentAt
          ? "No reply yet"
          : "Not sent",
      r?.attendingCount ?? null,
      r?.note ?? null,
      r?.updatedAt ?? null,
      "Guest list",
    ]);
  }
  for (const r of replies.filter((x) => !x.guestId)) {
    rows.push([
      r.name,
      null,
      r.phone,
      null,
      r.choice === "accepts" ? "Coming" : "Not coming",
      r.attendingCount,
      r.note,
      r.updatedAt,
      "Shared link",
    ]);
  }
  const csv = "﻿" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${inv.slug}-attendance.csv"`,
      "cache-control": "private, no-store",
    },
  });
}
