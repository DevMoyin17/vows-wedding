/**
 * GET /i/<slug>/preview.png: the old address of the link preview, kept for
 * links shared before it became a JPEG (preview.jpg).
 */
export async function GET(_request: Request, ctx: RouteContext<"/i/[slug]/preview.png">) {
  const { slug } = await ctx.params;
  return new Response(null, {
    status: 308,
    headers: { Location: `/i/${encodeURIComponent(slug)}/preview.jpg` },
  });
}
