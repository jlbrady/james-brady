import type { Interest } from "@/lib/domain/reading";

/**
 * The "Picked for you" reading list: where articles come from and what I'm interested in.
 * Edit freely. Each URL was checked live on 2026-12-11.
 */

export type SourceId = "nyt" | "wsj" | "bloomberg" | "globe" | "bostonmag" | "ars" | "hn";

/** Labels shown on the cards. */
export const SOURCE_LABELS: Record<SourceId, string> = {
  nyt: "NYT",
  wsj: "WSJ",
  bloomberg: "Bloomberg",
  globe: "Boston Globe",
  bostonmag: "Boston Magazine",
  ars: "Ars Technica",
  hn: "Hacker News",
};

export type Feed = { source: SourceId; url: string; kind: "rss" | "hn" };

export const FEEDS: Feed[] = [
  { source: "nyt", kind: "rss", url: "https://rss.nytimes.com/services/xml/rss/nyt/HomePage.xml" },
  { source: "nyt", kind: "rss", url: "https://rss.nytimes.com/services/xml/rss/nyt/Technology.xml" },
  { source: "nyt", kind: "rss", url: "https://rss.nytimes.com/services/xml/rss/nyt/Business.xml" },
  // The old feeds.a.dj.com URLs stopped updating in January 2025.
  { source: "wsj", kind: "rss", url: "https://feeds.content.dowjones.io/public/rss/RSSMarketsMain" },
  { source: "wsj", kind: "rss", url: "https://feeds.content.dowjones.io/public/rss/RSSWorldNews" },
  { source: "wsj", kind: "rss", url: "https://feeds.content.dowjones.io/public/rss/RSSUSnews" },
  { source: "bloomberg", kind: "rss", url: "https://www.bloomberg.com/feeds/news.rss" },
  { source: "bloomberg", kind: "rss", url: "https://www.bloomberg.com/feeds/markets/news.rss" },
  // The Globe's Arc feeds: the whole site (sports-heavy), then the Metro and Business sections.
  { source: "globe", kind: "rss", url: "https://www.bostonglobe.com/arc/outboundfeeds/rss/?outputType=xml" },
  { source: "globe", kind: "rss", url: "https://www.bostonglobe.com/arc/outboundfeeds/rss/section/metro/?outputType=xml" },
  { source: "globe", kind: "rss", url: "https://www.bostonglobe.com/arc/outboundfeeds/rss/section/business/?outputType=xml" },
  { source: "bostonmag", kind: "rss", url: "https://www.bostonmagazine.com/feed/" },
  { source: "ars", kind: "rss", url: "https://feeds.arstechnica.com/arstechnica/index" },
  { source: "hn", kind: "hn", url: "https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=40" },
];

/**
 * What I want more of. An article scores the weight of every interest it mentions (each
 * interest once). Terms are matched as whole words; a term with spaces matches as a phrase.
 * Words of one or two letters are ignored unless they are in SHORT_TOKENS
 * (lib/domain/reading.ts), so "series a" would only match "series".
 */
export const INTERESTS: Interest[] = [
  {
    label: "Prediction markets",
    weight: 3,
    terms: [
      "prediction market",
      "prediction markets",
      "kalshi",
      "polymarket",
      "event contract",
      "event contracts",
      "sports betting",
      "betting odds",
      "sportsbook",
    ],
  },
  {
    label: "Backend and infra",
    weight: 2,
    terms: ["kafka", "kubernetes", "postgres", "postgresql", "distributed system", "distributed systems"],
  },
  { label: "Python, TypeScript, React", weight: 2, terms: ["python", "typescript", "react"] },
  {
    label: "AI",
    weight: 2,
    terms: ["ai", "llm", "llms", "large language model", "large language models", "openai", "anthropic", "chatgpt"],
  },
  { label: "Startups", weight: 1.5, terms: ["startup", "startups", "y combinator", "yc", "founder", "founders"] },
  {
    label: "Markets and economy",
    weight: 1.5,
    terms: ["stock market", "stocks", "inflation", "interest rates", "economy", "recession", "fed", "treasury"],
  },
  { label: "Boston", weight: 1, terms: ["boston", "massachusetts", "cambridge"] },
];
