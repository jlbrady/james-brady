import { runTick } from "@/lib/cron";
import { refreshReading } from "@/lib/reading";

/**
 * Vercel Cron calls /api/cron/tick/0 … /api/cron/tick/23, one daily job per hour (Hobby plans only
 * allow daily jobs), with `Authorization: Bearer $CRON_SECRET`. The hour in the path is only there
 * to keep the 24 jobs distinct; the tick reads the real time itself.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const now = new Date();
  // The reading list refreshes first, on its own: a feed failure must never block reminder emails.
  let reading: Awaited<ReturnType<typeof refreshReading>> | { error: string };
  try {
    reading = await refreshReading(now);
  } catch (e) {
    reading = { error: e instanceof Error ? e.message : String(e) };
  }
  return Response.json({ ...(await runTick(now)), reading });
}
