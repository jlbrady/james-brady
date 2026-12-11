import { describe, expect, it } from "vitest";
import { INTERESTS } from "../site/reading.ts";
import {
  type ArticleRow,
  type Interest,
  type ReadingEvent,
  ageLabel,
  articleTokens,
  matchedInterests,
  rankArticles,
  shouldRefresh,
  sourceMultiplier,
  tokenAffinity,
  tokenize,
} from "./reading.ts";

const NOW = new Date("2026-12-11T12:00:00Z");
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const ago = (ms: number) => new Date(NOW.getTime() - ms);

const SEED: Interest[] = [
  { label: "Prediction markets", weight: 3, terms: ["prediction markets", "kalshi"] },
  { label: "Backend and infra", weight: 2, terms: ["kafka", "postgres"] },
  { label: "AI", weight: 2, terms: ["ai"] },
];

let nextId = 1;
function art(title: string, opts: Partial<Omit<ArticleRow, "publishedAt">> & { hoursAgo?: number } = {}): ArticleRow {
  const { hoursAgo = 1, ...rest } = opts;
  return {
    id: nextId++,
    url: `https://example.com/${nextId}`,
    source: "nyt",
    title,
    summary: "",
    publishedAt: ago(hoursAgo * HOUR),
    points: null,
    commentsUrl: null,
    ...rest,
  };
}

function ev(a: ArticleRow, kind: ReadingEvent["kind"], msAgo = HOUR): ReadingEvent {
  return { articleId: a.id, kind, source: a.source, tokens: articleTokens(a), at: ago(msAgo) };
}

const rank = (articles: ArticleRow[], events: ReadingEvent[] = [], limit = 12) =>
  rankArticles({ articles, events, interests: SEED, now: NOW, limit });

describe("tokenize", () => {
  it("lowercases, splits on punctuation and drops stopwords, numbers and short words", () => {
    expect(tokenize("Kalshi’s AI-driven odds: the S&P 500 in 2026, by a VC")).toEqual(["kalshi", "ai", "driven", "odds", "vc"]);
  });

  it("keeps the short words on the allowlist", () => {
    expect(tokenize("ML, EV and YC news")).toEqual(["ml", "ev", "yc", "news"]);
  });
});

describe("matchedInterests", () => {
  it("matches whole words, and multi-word terms only as phrases", () => {
    expect(matchedInterests(["kafka", "streams"], SEED).map((i) => i.label)).toEqual(["Backend and infra"]);
    expect(matchedInterests(["prediction", "markets", "boom"], SEED).map((i) => i.label)).toEqual(["Prediction markets"]);
    expect(matchedInterests(["markets", "prediction"], SEED)).toEqual([]);
    expect(matchedInterests(["kafkaesque"], SEED)).toEqual([]);
  });

  it("counts each interest once", () => {
    expect(matchedInterests(["kafka", "postgres", "kafka"], SEED)).toHaveLength(1);
  });

  it("every configured term can match something", () => {
    for (const i of INTERESTS) for (const t of i.terms) expect(tokenize(t), `${i.label}: "${t}"`).not.toEqual([]);
  });
});

describe("tokenAffinity", () => {
  it("adds clicks, subtracts dismissals harder, and halves every 30 days", () => {
    const a = art("Rust compilers");
    expect(tokenAffinity([ev(a, "click", 0)], NOW).get("rust")).toBeCloseTo(1);
    expect(tokenAffinity([ev(a, "click", 30 * DAY)], NOW).get("rust")).toBeCloseTo(0.5);
    expect(tokenAffinity([ev(a, "dismiss", 0)], NOW).get("rust")).toBeCloseTo(-1.5);
  });

  it("nudges down articles shown more than a day ago and never acted on", () => {
    const a = art("Celebrity gossip");
    expect(tokenAffinity([ev(a, "shown", 2 * DAY)], NOW).get("celebrity")).toBeCloseTo(-0.1 * 0.5 ** (2 / 30));
    expect(tokenAffinity([ev(a, "shown", 2 * HOUR)], NOW).get("celebrity") ?? 0).toBe(0);
    const clicked = tokenAffinity([ev(a, "shown", 2 * DAY), ev(a, "click", DAY)], NOW).get("celebrity")!;
    expect(clicked).toBeCloseTo(0.5 ** (1 / 30));
  });
});

describe("sourceMultiplier", () => {
  it("is 1 with no data", () => {
    expect(sourceMultiplier([], NOW)("nyt")).toBe(1);
  });

  it("follows each source's click rate against the overall rate, clamped to 0.6–1.6", () => {
    const events: ReadingEvent[] = [];
    for (let i = 0; i < 20; i++) {
      const n = art(`nyt ${i}`, { source: "nyt" });
      const w = art(`wsj ${i}`, { source: "wsj" });
      events.push(ev(n, "shown", 0), ev(w, "shown", 0));
      if (i < 10) events.push(ev(w, "click", 0));
    }
    const m = sourceMultiplier(events, NOW);
    expect(m("nyt")).toBe(0.6);
    expect(m("wsj")).toBe(1.6);
    expect(m("ars")).toBeCloseTo((0 + 10 * 0.25) / (0 + 10) / 0.25);
  });
});

describe("rankArticles", () => {
  it("on a cold start ranks by interests, freshness and HN points, with reasons", () => {
    const kalshi = art("Kalshi volume doubles", { source: "bloomberg", hoursAgo: 3 });
    const kafka = art("Kafka 5 released", { source: "ars", hoursAgo: 3 });
    const hn = art("A neat tool", { source: "hn", points: 999, hoursAgo: 3 });
    const plain = art("Local bakery opens", { source: "globe", hoursAgo: 3 });
    const picks = rank([plain, hn, kafka, kalshi]);
    expect(picks.map((p) => p.id)).toEqual([kalshi.id, kafka.id, hn.id, plain.id]);
    expect(picks.map((p) => p.reason)).toEqual(["Prediction markets", "Backend and infra", "Popular on HN", "Recent"]);
  });

  it("prefers fresher articles: half the boost every 18 hours", () => {
    const fresh = art("Kafka news", { source: "ars", hoursAgo: 1 });
    const old = art("Kafka update", { source: "wsj", hoursAgo: 40 });
    const [a, b] = rank([old, fresh]);
    expect([a.id, b.id]).toEqual([fresh.id, old.id]);
    expect(b.score / a.score).toBeCloseTo(0.5 ** (39 / 18));
  });

  it("skips anything older than 72 hours", () => {
    expect(rank([art("Kafka old", { hoursAgo: 73 })])).toEqual([]);
  });

  it("learns from clicks", () => {
    const read = art("Rust in production");
    const rust = art("Rust compiler gets faster", { source: "ars" });
    const other = art("Gardening tips for winter", { source: "wsj" });
    const before = rank([other, rust]);
    expect(before[0].score).toBe(before[1].score);
    const after = rank([other, rust, read], [ev(read, "shown"), ev(read, "click")]);
    expect(after[0].id).toBe(rust.id);
    expect(after[0].reason).toBe("You read about Rust");
  });

  it("suppresses topics I dismiss", () => {
    const gone = art("Celebrity divorce drama");
    const celeb = art("Celebrity wedding photos", { source: "wsj" });
    const plain = art("Bridge repairs scheduled", { source: "globe" });
    const picks = rank([celeb, plain, gone], [ev(gone, "shown"), ev(gone, "dismiss")]);
    expect(picks.map((p) => p.id)).toEqual([plain.id, celeb.id]);
  });

  it("never shows an article I clicked or dismissed again", () => {
    const clicked = art("Kalshi one");
    const dismissed = art("Kalshi two", { source: "wsj" });
    const picks = rank([clicked, dismissed], [ev(clicked, "click"), ev(dismissed, "dismiss")]);
    expect(picks).toEqual([]);
  });

  it("caps each source at three", () => {
    const titles = ["Kalshi expands to Canada", "Kalshi volume record", "Kalshi lawsuit filed", "Kalshi adds elections", "Kalshi hires economist"];
    const list = titles.map((t) => art(t, { source: "nyt" }));
    const picks = rank([...list, art("Postgres tuning", { source: "ars" })]);
    expect(picks.filter((p) => p.source === "nyt")).toHaveLength(3);
    expect(picks).toHaveLength(4);
  });

  it("drops near-duplicate headlines, keeping the higher score", () => {
    const a = art("Fed raises interest rates again", { source: "wsj", hoursAgo: 1 });
    const b = art("Fed raises interest rates again, stocks fall", { source: "bloomberg", hoursAgo: 5 });
    expect(rank([b, a]).map((p) => p.id)).toEqual([a.id]);
  });

  it("keeps the last slot for a wildcard: the freshest article with no signal", () => {
    const hits = ["Kalshi", "Kafka", "Postgres"].map((t, i) => art(`${t} headline ${i}`, { source: ["nyt", "wsj", "ars"][i], hoursAgo: 2 }));
    const strongish = art("AI chips shortage", { source: "bloomberg", hoursAgo: 10 });
    const oldPlain = art("Museum reopens downtown", { source: "globe", hoursAgo: 30 });
    const newPlain = art("Ferry schedule changes", { source: "globe", hoursAgo: 3 });
    const picks = rank([...hits, strongish, oldPlain, newPlain], [], 4);
    expect(picks).toHaveLength(4);
    expect(picks.slice(0, 3).every((p) => p.reason !== "Wildcard")).toBe(true);
    expect(picks[3]).toMatchObject({ id: newPlain.id, reason: "Wildcard" });
    expect(picks.map((p) => p.id)).not.toContain(strongish.id);
  });

  it("fills the last slot by score when no article qualifies as a wildcard", () => {
    const list = ["Kalshi", "Kafka", "Postgres", "AI"].map((t, i) => art(`${t} item ${i}`, { source: ["nyt", "wsj", "ars", "bloomberg"][i] }));
    const picks = rank(list, [], 4);
    expect(picks).toHaveLength(4);
    expect(picks.some((p) => p.reason === "Wildcard")).toBe(false);
  });
});

describe("shouldRefresh", () => {
  it("refreshes with no data, or once the newest fetch is 3.5 hours old", () => {
    expect(shouldRefresh(null, NOW)).toBe(true);
    expect(shouldRefresh(ago(3.5 * HOUR), NOW)).toBe(true);
    expect(shouldRefresh(ago(3.4 * HOUR), NOW)).toBe(false);
  });
});

describe("ageLabel", () => {
  it("says how long ago, in the largest whole unit", () => {
    expect(ageLabel(ago(30_000), NOW)).toBe("just now");
    expect(ageLabel(ago(5 * 60_000), NOW)).toBe("5m ago");
    expect(ageLabel(ago(3 * HOUR + 59 * 60_000), NOW)).toBe("3h ago");
    expect(ageLabel(ago(50 * HOUR), NOW)).toBe("2d ago");
    expect(ageLabel(new Date(NOW.getTime() + HOUR), NOW)).toBe("just now");
  });
});
