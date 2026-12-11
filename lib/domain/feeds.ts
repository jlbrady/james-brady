/**
 * Hand-rolled RSS 2.0 / Atom and Hacker News (Algolia) parsing for the reading list.
 * Pure: the fetch time is passed in. No XML dependency, so this reads only what we use:
 * title, link, summary and date from each <item> or <entry>.
 */

export type FeedArticle = {
  source: string;
  url: string;
  title: string;
  summary: string;
  publishedAt: Date;
  points: number | null;
  commentsUrl: string | null;
};

const SUMMARY_MAX = 280;

/** Query parameters that only track where a click came from. */
// mod: WSJ. rss_id, s_campaign: Boston Globe. Each feed tags the same story differently.
const TRACKING = new Set(["partner", "smid", "emc", "mod", "rss_id", "s_campaign"]);

const NAMED: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  hellip: "…",
  mdash: "—",
  ndash: "–",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  laquo: "«",
  raquo: "»",
  bull: "•",
  middot: "·",
  copy: "©",
  reg: "®",
  trade: "™",
  eacute: "é",
};

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (whole, body: string) => {
    if (body[0] === "#") {
      const code = body[1] === "x" || body[1] === "X" ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
    }
    return NAMED[body] ?? whole;
  });
}

/**
 * Element text as plain text. CDATA is taken as is, everything else is entity-decoded;
 * the result may be HTML (escaped or in CDATA), so tags are stripped and entities decoded
 * once more. Whitespace collapses to single spaces.
 */
export function cleanText(raw: string): string {
  const parts = raw.split(/(<!\[CDATA\[[\s\S]*?\]\]>)/);
  const html = parts.map((p) => (p.startsWith("<![CDATA[") ? p.slice(9, -3) : decodeEntities(p))).join("");
  const text = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<\/?[a-zA-Z][^>]*>/g, " ");
  return decodeEntities(text).replace(/\s+/g, " ").trim();
}

/** An http(s) URL without tracking parameters or fragment, or null. */
export function normalizeUrl(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  for (const key of [...url.searchParams.keys()]) {
    if (key.toLowerCase().startsWith("utm_") || TRACKING.has(key.toLowerCase())) url.searchParams.delete(key);
  }
  url.hash = "";
  return url.toString();
}

function truncate(s: string, max = SUMMARY_MAX): string {
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s.,;:–—-]+$/, "")}…`;
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Inner text of the first <name>…</name> in a block, or null. Ignores <name:suffix>. */
function tag(block: string, name: string): string | null {
  const n = escapeRe(name);
  const m = new RegExp(`<${n}(?:\\s[^>]*)?>([\\s\\S]*?)</${n}>`, "i").exec(block);
  return m ? m[1] : null;
}

function attr(tagText: string, name: string): string | null {
  const m = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i").exec(tagText);
  return m ? decodeEntities(m[1] ?? m[2]) : null;
}

/** RSS <link>url</link>, else Atom <link href> with rel="alternate" or no rel, else a permalink guid. */
function itemLink(block: string): string | null {
  const rss = tag(block, "link");
  const rssUrl = rss ? normalizeUrl(cleanText(rss)) : null;
  if (rssUrl) return rssUrl;
  for (const m of block.matchAll(/<link\s[^>]*>/gi)) {
    const rel = attr(m[0], "rel");
    const href = attr(m[0], "href");
    if (href && (rel === null || rel === "alternate")) {
      const url = normalizeUrl(href);
      if (url) return url;
    }
  }
  const guid = /<guid(\s[^>]*)?>([\s\S]*?)<\/guid>/i.exec(block);
  if (guid && attr(guid[1] ?? "", "isPermaLink") !== "false") return normalizeUrl(cleanText(guid[2]));
  return null;
}

function itemDate(block: string, fetchedAt: Date): Date {
  for (const name of ["pubDate", "published", "updated", "dc:date"]) {
    const raw = tag(block, name);
    if (raw === null) continue;
    const t = Date.parse(cleanText(raw));
    if (Number.isFinite(t)) return t > fetchedAt.getTime() ? fetchedAt : new Date(t);
  }
  return fetchedAt;
}

function itemSummary(block: string): string {
  for (const name of ["description", "summary", "content"]) {
    const raw = tag(block, name);
    if (raw === null) continue;
    // WordPress feeds (Boston Magazine) cut off with "[…]" and end with
    // "The post <title> appeared first on <site>."
    const text = cleanText(raw)
      .replace(/\s*The post .+ appeared first on .+$/, "")
      .replace(/\s*\[…\]/g, "…");
    if (text) return truncate(text);
  }
  return "";
}

export function dedupeByUrl<T extends { url: string }>(list: T[]): T[] {
  const seen = new Set<string>();
  return list.filter((a) => (seen.has(a.url) ? false : (seen.add(a.url), true)));
}

/** Every <item> (RSS) or <entry> (Atom) with a title and an http(s) link, deduped by URL. */
export function parseFeed(xml: string, source: string, fetchedAt: Date): FeedArticle[] {
  const blocks = [...xml.matchAll(/<(item|entry)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi)].map((m) => m[2]);
  const out: FeedArticle[] = [];
  for (const block of blocks) {
    const titleRaw = tag(block, "title");
    const title = titleRaw ? cleanText(titleRaw) : "";
    const url = itemLink(block);
    if (!title || !url) continue;
    out.push({
      source,
      url,
      title,
      summary: itemSummary(block),
      publishedAt: itemDate(block, fetchedAt),
      points: null,
      commentsUrl: null,
    });
  }
  return dedupeByUrl(out);
}

type HnHit = { title?: unknown; url?: unknown; points?: unknown; objectID?: unknown; created_at?: unknown };

/** Hacker News front page from the Algolia search API. */
export function parseHn(json: unknown, fetchedAt: Date): FeedArticle[] {
  const hits = (json as { hits?: unknown } | null)?.hits;
  if (!Array.isArray(hits)) return [];
  const out: FeedArticle[] = [];
  for (const h of hits as HnHit[]) {
    if (typeof h?.title !== "string" || !h.title.trim() || typeof h.objectID !== "string") continue;
    const commentsUrl = `https://news.ycombinator.com/item?id=${encodeURIComponent(h.objectID)}`;
    const url = (typeof h.url === "string" && normalizeUrl(h.url)) || commentsUrl;
    const t = typeof h.created_at === "string" ? Date.parse(h.created_at) : NaN;
    out.push({
      source: "hn",
      url,
      title: cleanText(h.title),
      summary: "",
      publishedAt: Number.isFinite(t) && t <= fetchedAt.getTime() ? new Date(t) : fetchedAt,
      points: typeof h.points === "number" ? h.points : null,
      commentsUrl,
    });
  }
  return dedupeByUrl(out);
}
