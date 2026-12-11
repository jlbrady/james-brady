import { eq, gte, lt, max, sql } from "drizzle-orm";
import { getDb } from "./db/client.ts";
import { readingArticles, readingEvents } from "./db/schema.ts";
import { dedupeByUrl, parseFeed, parseHn, type FeedArticle } from "./domain/feeds.ts";
import {
  CANDIDATE_HOURS,
  articleTokens,
  rankArticles,
  shouldRefresh,
  type ArticleRow,
  type EventKind,
} from "./domain/reading.ts";
import { corsOrigin } from "./routing.ts";
import { FEEDS, INTERESTS, type Feed } from "./site/reading.ts";

const HOUR = 3_600_000;
const KEEP_DAYS = 14;
const FEED_TIMEOUT_MS = 8_000;
const UPSERT_CHUNK = 500;
/** Generic on purpose: no owner name or domain goes to the feed hosts. */
const USER_AGENT = "Mozilla/5.0 (compatible; reading-list/1.0)";

export type RefreshResult =
  | { refreshed: false; lastFetchedAt: string | null }
  | {
      refreshed: true;
      fetched: Record<string, number>;
      failed: { url: string; error: string }[];
      upserted: number;
      pruned: number;
    };

async function fetchFeed(feed: Feed, now: Date): Promise<FeedArticle[]> {
  const res = await fetch(feed.url, {
    headers: { "User-Agent": USER_AGENT, Accept: feed.kind === "hn" ? "application/json" : "application/rss+xml, application/xml, text/xml" },
    signal: AbortSignal.timeout(FEED_TIMEOUT_MS),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const list = feed.kind === "hn" ? parseHn(await res.json(), now) : parseFeed(await res.text(), feed.source, now);
  // A block page or an empty feed parses to nothing: count it as a failure so it shows up.
  if (list.length === 0) throw new Error("no items");
  return list;
}

/**
 * Called by the hourly cron tick. Fetches every feed when the newest fetch is 3.5 hours old
 * (about every 4 hours, and again next hour after a total failure), upserts on URL, and prunes
 * articles published more than 14 days ago. One dead feed never stops the rest.
 */
export async function refreshReading(now: Date): Promise<RefreshResult> {
  const db = getDb();
  const [{ last }] = await db.select({ last: max(readingArticles.fetchedAt) }).from(readingArticles);
  if (!shouldRefresh(last ?? null, now)) return { refreshed: false, lastFetchedAt: last?.toISOString() ?? null };

  const settled = await Promise.allSettled(FEEDS.map((f) => fetchFeed(f, now)));
  const fetched: Record<string, number> = {};
  const failed: { url: string; error: string }[] = [];
  const all: FeedArticle[] = [];
  settled.forEach((r, i) => {
    const feed = FEEDS[i];
    if (r.status === "fulfilled") {
      fetched[feed.source] = (fetched[feed.source] ?? 0) + r.value.length;
      all.push(...r.value);
    } else {
      failed.push({ url: feed.url, error: r.reason instanceof Error ? r.reason.message : String(r.reason) });
    }
  });

  // Postgres refuses one INSERT … ON CONFLICT that hits the same key twice, so dedupe first.
  const rows = dedupeByUrl(all).map((a) => ({ ...a, fetchedAt: now }));
  let upserted = 0;
  for (let i = 0; i < rows.length; i += UPSERT_CHUNK) {
    const chunk = rows.slice(i, i + UPSERT_CHUNK);
    await db
      .insert(readingArticles)
      .values(chunk)
      .onConflictDoUpdate({
        target: readingArticles.url,
        set: {
          title: sql`excluded.title`,
          summary: sql`excluded.summary`,
          points: sql`excluded.points`,
          fetchedAt: sql`excluded.fetched_at`,
        },
      });
    upserted += chunk.length;
  }

  const cutoff = new Date(now.getTime() - KEEP_DAYS * 24 * HOUR);
  const pruned = await db.delete(readingArticles).where(lt(readingArticles.publishedAt, cutoff)).returning({ id: readingArticles.id });

  return { refreshed: true, fetched, failed, upserted, pruned: pruned.length };
}

export type ReadingItem = {
  id: number;
  url: string;
  source: string;
  title: string;
  summary: string;
  publishedAt: string;
  points: number | null;
  commentsUrl: string | null;
  reason: string;
};

/** Ranked picks for the owner. Records a `shown` event for each (the first time only). */
export async function pickReading(now: Date): Promise<ReadingItem[]> {
  const db = getDb();
  const since = new Date(now.getTime() - CANDIDATE_HOURS * HOUR);
  const [articles, events] = await Promise.all([
    db.select().from(readingArticles).where(gte(readingArticles.publishedAt, since)),
    db.select().from(readingEvents),
  ]);
  const picks = rankArticles({ articles, events, interests: INTERESTS, now });
  if (picks.length) {
    await db
      .insert(readingEvents)
      .values(picks.map((p) => ({ articleId: p.id, kind: "shown" as const, source: p.source, tokens: articleTokens(p), at: now })))
      .onConflictDoNothing();
  }
  return picks.map((p) => ({
    id: p.id,
    url: p.url,
    source: p.source,
    title: p.title,
    summary: p.summary,
    publishedAt: p.publishedAt.toISOString(),
    points: p.points,
    commentsUrl: p.commentsUrl,
    reason: p.reason,
  }));
}

export async function findArticle(id: number): Promise<ArticleRow | null> {
  const [a] = await getDb().select().from(readingArticles).where(eq(readingArticles.id, id));
  return a ?? null;
}

/** Records a click or dismiss, at most once per article and kind. */
export async function recordEvent(article: ArticleRow, kind: Exclude<EventKind, "shown">, now: Date): Promise<void> {
  await getDb()
    .insert(readingEvents)
    .values({ articleId: article.id, kind, source: article.source, tokens: articleTokens(article), at: now })
    .onConflictDoNothing();
}

/** A positive whole number from a route segment, or null. */
export function parseId(raw: string): number | null {
  return /^[1-9]\d{0,9}$/.test(raw) && Number(raw) <= 2_147_483_647 ? Number(raw) : null;
}

/**
 * Headers for every reading API response: credentialed CORS for allowed origins only
 * (lib/routing.ts corsOrigin), and never cached anywhere.
 */
export function readingHeaders(request: Request, extra: Record<string, string> = {}): Headers {
  const h = new Headers({ "Cache-Control": "private, no-store", Vary: "Origin", ...extra });
  const origin = corsOrigin(request.headers.get("origin"));
  if (origin) {
    h.set("Access-Control-Allow-Origin", origin);
    h.set("Access-Control-Allow-Credentials", "true");
  }
  return h;
}

/** Preflight answer shared by the three routes. */
export function readingPreflight(request: Request, methods: string): Response {
  return new Response(null, {
    status: 204,
    headers: readingHeaders(request, { "Access-Control-Allow-Methods": `${methods}, OPTIONS`, "Access-Control-Max-Age": "600" }),
  });
}

