import { auth, isOwner } from "@/lib/auth";
import { corsOrigin } from "@/lib/routing";
import { findArticle, parseId, readingHeaders, readingPreflight, recordEvent } from "@/lib/reading";

/**
 * "Not interested". A simple POST (no body, no custom headers), so the browser sends no
 * preflight; the Origin check here is what stops other sites from posting it.
 */
export async function POST(request: Request, ctx: RouteContext<"/api/reading/dismiss/[id]">) {
  const headers = readingHeaders(request);
  if (!corsOrigin(request.headers.get("origin"))) return new Response("Forbidden", { status: 403, headers });
  if (!isOwner(await auth())) return Response.json({ locked: true }, { status: 401, headers });
  const id = parseId((await ctx.params).id);
  const article = id === null ? null : await findArticle(id);
  if (!article) return new Response("Not found", { status: 404, headers });
  await recordEvent(article, "dismiss", new Date());
  return new Response(null, { status: 204, headers });
}

export function OPTIONS(request: Request) {
  return readingPreflight(request, "POST");
}
