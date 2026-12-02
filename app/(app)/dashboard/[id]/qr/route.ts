import type { NextRequest } from "next/server";
import { getEditableInvitation } from "@/lib/editor/load";
import { invitationUrl } from "@/lib/invitation/hosts";
import { qrPng } from "@/lib/share/qr";

/** GET /dashboard/<id>/qr: the couple's QR code as a PNG download (their own, live invitation only). */
export async function GET(_request: NextRequest, ctx: RouteContext<"/dashboard/[id]/qr">) {
  const { id } = await ctx.params;
  const inv = await getEditableInvitation(id);
  if (!inv || inv.status !== "published") return new Response("Not found", { status: 404 });
  const png = await qrPng(invitationUrl(inv.slug));
  return new Response(new Uint8Array(png), {
    headers: {
      "content-type": "image/png",
      "content-disposition": `attachment; filename="${inv.slug}-qr.png"`,
      "cache-control": "private, no-store",
    },
  });
}
