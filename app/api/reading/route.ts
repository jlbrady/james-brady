import { auth, isOwner } from "@/lib/auth";
import { pickReading, readingHeaders, readingPreflight } from "@/lib/reading";

/**
 * The homepage carousel's list. Owner only: anyone else gets 401 {locked: true} and no article
 * data. proxy.ts leaves /api/reading to this check (authGuards) so the answer is JSON, not a
 * sign-in redirect. Called cross-origin from jamesbrady.dev with credentials.
 */
export async function GET(request: Request) {
  if (!isOwner(await auth())) {
    return Response.json({ locked: true }, { status: 401, headers: readingHeaders(request) });
  }
  return Response.json({ items: await pickReading(new Date()) }, { headers: readingHeaders(request) });
}

export function OPTIONS(request: Request) {
  return readingPreflight(request, "GET");
}
