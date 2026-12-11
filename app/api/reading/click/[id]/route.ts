import { auth, isOwner } from "@/lib/auth";
import { findArticle, parseId, readingHeaders, readingPreflight, recordEvent } from "@/lib/reading";

/**
 * Card links go through here: records a click for the owner, then redirects to the article.
 * The target is always the URL stored for that id, never one from the request, so this can't
 * be used as an open redirect.
 */
export async function GET(request: Request, ctx: RouteContext<"/api/reading/click/[id]">) {
  const id = parseId((await ctx.params).id);
  const article = id === null ? null : await findArticle(id);
  if (!article) return new Response("Not found", { status: 404, headers: readingHeaders(request) });
  if (isOwner(await auth())) await recordEvent(article, "click", new Date());
  return new Response(null, { status: 302, headers: readingHeaders(request, { Location: article.url }) });
}

export function OPTIONS(request: Request) {
  return readingPreflight(request, "GET");
}
