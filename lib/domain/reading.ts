/**
 * Ranking for the "Picked for you" reading list. Pure: `now` is passed in.
 *
 * score = (0.5 + seed + learned + hnBoost) × 0.5^(ageHours / 18) × sourceMultiplier
 * - seed: weights of the interests an article mentions (lib/site/reading.ts), each once.
 * - learned: 2·tanh(Σ token affinity / 3), affinity learned from clicks and dismissals.
 * - hnBoost: log10(1 + points) / 3.
 * - sourceMultiplier: smoothed click rate of the source against the overall rate.
 * Every learned signal halves every 30 days.
 */

export type Interest = { label: string; weight: number; terms: string[] };

export type ArticleRow = {
  id: number;
  url: string;
  source: string;
  title: string;
  summary: string;
  publishedAt: Date;
  points: number | null;
  commentsUrl: string | null;
};

export type EventKind = "shown" | "click" | "dismiss";

/** Source and tokens are copied onto the event, so learning outlives pruned articles. */
export type ReadingEvent = { articleId: number; kind: EventKind; source: string; tokens: string[]; at: Date };

export type RankedArticle = ArticleRow & { score: number; reason: string };

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export const CANDIDATE_HOURS = 72;
export const FRESHNESS_HALF_LIFE_HOURS = 18;
export const LEARNING_HALF_LIFE_DAYS = 30;
export const REFRESH_EVERY_HOURS = 3.5;

const WEIGHT = { click: 1, dismiss: -1.5, ignored: -0.1 } as const;
/** A "shown" counts as ignored once it is this old with no click or dismiss. */
const IGNORED_AFTER = DAY;
const SMOOTHING = 10;
const SOURCE_CLAMP = [0.6, 1.6] as const;
const NEAR_DUPLICATE = 0.5;

/** Words of one or two letters that still carry meaning. */
export const SHORT_TOKENS = new Set(["ai", "ml", "ev", "vc", "yc"]);

const STOPWORDS = new Set(
  (
    "the and for are but not you your all any can had has have her his him how its our out she they them their there " +
    "this that these those was were what when where which who whom why will with would from into about after over " +
    "than then also just more most some such only own same very too here now yet amid via per off upon while because " +
    "before between during under again further once both each few other nor does did doing been being get gets got " +
    "may might could should must shall says said say one two three four five six seven eight nine ten its it's"
  ).split(" "),
);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((t) => (t.length >= 3 || SHORT_TOKENS.has(t)) && !STOPWORDS.has(t) && !/^\p{N}+$/u.test(t));
}

/** The distinct tokens of an article's title and summary. */
export function articleTokens(a: Pick<ArticleRow, "title" | "summary">): string[] {
  return [...new Set(tokenize(`${a.title} ${a.summary}`))];
}

function containsPhrase(tokens: string[], phrase: string[]): boolean {
  if (phrase.length === 0) return false;
  if (phrase.length === 1) return tokens.includes(phrase[0]);
  outer: for (let i = 0; i + phrase.length <= tokens.length; i++) {
    for (let j = 0; j < phrase.length; j++) if (tokens[i + j] !== phrase[j]) continue outer;
    return true;
  }
  return false;
}

/** Interests mentioned in a token sequence, in configured order. */
export function matchedInterests(tokens: string[], interests: Interest[]): Interest[] {
  return interests.filter((i) => i.terms.some((term) => containsPhrase(tokens, tokenize(term))));
}

function decay(at: Date, now: Date): number {
  return 0.5 ** (Math.max(0, now.getTime() - at.getTime()) / DAY / LEARNING_HALF_LIFE_DAYS);
}

function actedOn(events: ReadingEvent[]): Set<number> {
  return new Set(events.filter((e) => e.kind !== "shown").map((e) => e.articleId));
}

/** Learned weight per token: click +1, dismiss −1.5, shown over a day ago and ignored −0.1. */
export function tokenAffinity(events: ReadingEvent[], now: Date): Map<string, number> {
  const acted = actedOn(events);
  const out = new Map<string, number>();
  for (const e of events) {
    const w =
      e.kind === "click"
        ? WEIGHT.click
        : e.kind === "dismiss"
          ? WEIGHT.dismiss
          : now.getTime() - e.at.getTime() > IGNORED_AFTER && !acted.has(e.articleId)
            ? WEIGHT.ignored
            : 0;
    if (w === 0) continue;
    const d = w * decay(e.at, now);
    for (const t of new Set(e.tokens)) out.set(t, (out.get(t) ?? 0) + d);
  }
  return out;
}

/** (clicks_s + 10·ctr) / (shown_s + 10) / ctr, clamped to 0.6–1.6; 1 with no clicks yet. */
export function sourceMultiplier(events: ReadingEvent[], now: Date): (source: string) => number {
  const clicks = new Map<string, number>();
  const shown = new Map<string, number>();
  let totalClicks = 0;
  let totalShown = 0;
  for (const e of events) {
    const d = decay(e.at, now);
    if (e.kind === "click") {
      clicks.set(e.source, (clicks.get(e.source) ?? 0) + d);
      totalClicks += d;
    } else if (e.kind === "shown") {
      shown.set(e.source, (shown.get(e.source) ?? 0) + d);
      totalShown += d;
    }
  }
  if (totalShown <= 0 || totalClicks <= 0) return () => 1;
  const ctr = totalClicks / totalShown;
  return (source) => {
    const m = ((clicks.get(source) ?? 0) + SMOOTHING * ctr) / ((shown.get(source) ?? 0) + SMOOTHING) / ctr;
    return Math.min(SOURCE_CLAMP[1], Math.max(SOURCE_CLAMP[0], m));
  };
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 0;
  let both = 0;
  for (const t of a) if (b.has(t)) both++;
  return both / (a.size + b.size - both);
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

type Scored = RankedArticle & { titleTokens: Set<string>; hasSignal: boolean };

type RankInput = {
  articles: ArticleRow[];
  events: ReadingEvent[];
  interests: Interest[];
  now: Date;
  limit?: number;
  perSource?: number;
};

/**
 * Up to `limit` picks: best scores first, skipping near-duplicate headlines and more than
 * `perSource` from one source. The last slot goes to a wildcard, the freshest article with
 * no interest or learned signal, so new interests can surface.
 */
export function rankArticles({ articles, events, interests, now, limit = 12, perSource = 3 }: RankInput): RankedArticle[] {
  const acted = actedOn(events);
  const affinity = tokenAffinity(events, now);
  const multiplier = sourceMultiplier(events, now);

  const scored: Scored[] = articles
    .filter((a) => now.getTime() - a.publishedAt.getTime() <= CANDIDATE_HOURS * HOUR && !acted.has(a.id))
    .map((a) => {
      const tokens = articleTokens(a);
      const seedMatches = new Map<string, Interest>();
      for (const text of [a.title, a.summary]) {
        for (const i of matchedInterests(tokenize(text), interests)) seedMatches.set(i.label, i);
      }
      const seed = [...seedMatches.values()].reduce((s, i) => s + i.weight, 0);
      const known = tokens.filter((t) => affinity.has(t));
      const learnedSum = known.reduce((s, t) => s + affinity.get(t)!, 0);
      const learned = 2 * Math.tanh(learnedSum / 3);
      const hnBoost = a.points !== null && a.points > 0 ? Math.log10(1 + a.points) / 3 : 0;
      const ageHours = Math.max(0, now.getTime() - a.publishedAt.getTime()) / HOUR;
      const score = (0.5 + seed + learned + hnBoost) * 0.5 ** (ageHours / FRESHNESS_HALF_LIFE_HOURS) * multiplier(a.source);

      const topInterest = [...seedMatches.values()].sort((x, y) => y.weight - x.weight)[0];
      const topToken = known.filter((t) => affinity.get(t)! > 0).sort((x, y) => affinity.get(y)! - affinity.get(x)!)[0];
      const reason = topInterest
        ? topInterest.label
        : topToken && learnedSum > 0
          ? `You read about ${capitalize(topToken)}`
          : a.source === "hn"
            ? "Popular on HN"
            : "Recent";

      return { ...a, score, reason, titleTokens: new Set(tokenize(a.title)), hasSignal: seed > 0 || known.length > 0 };
    })
    .sort((x, y) => y.score - x.score || y.publishedAt.getTime() - x.publishedAt.getTime() || x.id - y.id);

  const picked: Scored[] = [];
  const perSourceCount = new Map<string, number>();
  const fits = (c: Scored) =>
    !picked.includes(c) &&
    (perSourceCount.get(c.source) ?? 0) < perSource &&
    picked.every((p) => jaccard(p.titleTokens, c.titleTokens) < NEAR_DUPLICATE);
  const take = (c: Scored) => {
    picked.push(c);
    perSourceCount.set(c.source, (perSourceCount.get(c.source) ?? 0) + 1);
  };

  for (const c of scored) {
    if (picked.length >= limit - 1) break;
    if (fits(c)) take(c);
  }
  const wildcard = [...scored]
    .sort((x, y) => y.publishedAt.getTime() - x.publishedAt.getTime())
    .find((c) => !c.hasSignal && fits(c));
  if (wildcard && picked.length < limit) take({ ...wildcard, reason: "Wildcard" });
  else for (const c of scored) if (picked.length < limit && fits(c)) take(c);

  return picked.map((p) => ({
    id: p.id,
    url: p.url,
    source: p.source,
    title: p.title,
    summary: p.summary,
    publishedAt: p.publishedAt,
    points: p.points,
    commentsUrl: p.commentsUrl,
    score: p.score,
    reason: p.reason,
  }));
}

/** Refresh when there is no data, or the newest fetch is at least 3.5 hours old. */
export function shouldRefresh(lastFetchedAt: Date | null, now: Date): boolean {
  return lastFetchedAt === null || now.getTime() - lastFetchedAt.getTime() >= REFRESH_EVERY_HOURS * HOUR;
}

/** "just now", "5m ago", "3h ago", "2d ago". */
export function ageLabel(publishedAt: Date, now: Date): string {
  const minutes = Math.floor((now.getTime() - publishedAt.getTime()) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${hours}h ago` : `${Math.floor(hours / 24)}d ago`;
}
