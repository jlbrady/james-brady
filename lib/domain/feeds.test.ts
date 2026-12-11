import { describe, expect, it } from "vitest";
import { cleanText, decodeEntities, dedupeByUrl, normalizeUrl, parseFeed, parseHn } from "./feeds.ts";

const FETCHED = new Date("2026-12-11T06:00:00Z");

// Fixtures copy each source's real shape (checked live 2026-12-11) with made-up text.

const NYT = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:atom="http://www.w3.org/2005/Atom" version="2.0">
  <channel>
    <title>NYT &gt; Technology</title>
    <link>https://www.nytimes.com/section/technology</link>
    <atom:link href="https://rss.nytimes.com/services/xml/rss/nyt/Technology.xml" rel="self" type="application/rss+xml"></atom:link>
    <item>
      <title>Chipmaker’s Stock Erases Its Gains</title>
      <link>https://www.nytimes.com/2026/12/10/business/chip-stock.html?smid=url-share&amp;partner=rss&amp;emc=rss</link>
      <guid isPermaLink="true">https://www.nytimes.com/2026/12/10/business/chip-stock.html</guid>
      <atom:link href="https://www.nytimes.com/2026/12/10/business/chip-stock.html" rel="standout"></atom:link>
      <description>The company’s share price has faced pressure &amp; scrutiny.</description>
      <dc:creator>A Reporter</dc:creator>
      <pubDate>Thu, 10 Dec 2026 22:39:27 +0000</pubDate>
      <category domain="http://www.nytimes.com/namespaces/keywords/des">Stocks and Bonds</category>
    </item>
  </channel>
</rss>`;

const WSJ = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/">
<channel>
<title>WSJ.com: Markets</title>
<item>
<guid isPermaLink="false">lc-wsj-stock-market-12-10-2026</guid>
<title>Stocks Slide After CPI Data</title>
<description>Dow drops after the inflation report</description>
<link>https://www.wsj.com/livecoverage/stock-market-12-10-2026?mod=rss_markets_main</link>
<pubDate>Thu, 10 Dec 2026 09:58:08 GMT</pubDate>
<media:content url="https://images.wsj.net/im-1" medium="image" type="image/jpeg">
</media:content>
</item>
</channel>
</rss>`;

const BLOOMBERG = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">
    <channel>
        <item>
            <title><![CDATA[Economists Extend Rate Predictions Into 2027 & Beyond]]></title>
            <description><![CDATA[The central bank will extend its increases, economists predict.]]></description>
            <link>https://www.bloomberg.com/news/articles/2026-12-11/economists-extend</link>
            <guid isPermaLink="false">TPRXSNKIJH9800</guid>
            <dc:creator><![CDATA[Two Reporters]]></dc:creator>
            <pubDate>Fri, 11 Dec 2026 05:15:00 GMT</pubDate>
        </item>
    </channel>
</rss>`;

const GLOBE = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/"><channel><item><title><![CDATA[Overdose rates higher in redlined neighborhoods, study finds]]></title><link>https://www.bostonglobe.com/2026/12/11/metro/redlining-overdose/?rss_id=section_rss_full&amp;s_campaign=bg:full:rss:section</link><guid isPermaLink="true">https://www.bostonglobe.com/2026/12/11/metro/redlining-overdose/</guid><dc:creator><![CDATA[A Reporter]]></dc:creator><description><![CDATA[Researchers found neighborhoods with the most redlining had higher rates, where investment wasn’t restricted.]]></description><atom:updated>Fri, 11 Dec 2026 05:01:01 +0000</atom:updated><pubDate>Fri, 11 Dec 2026 05:01:00 +0000</pubDate><category domain="overline"><![CDATA[Money, Power, Inequality]]></category><content:encoded><![CDATA[<p>Full body.</p>]]></content:encoded><media:content type="image/jpeg" url="https://example.com/a.jpg?auth=x&amp;width=4000"><media:description type="plain"><![CDATA[A caption.]]></media:description></media:content></item></channel></rss>`;

const BOSTON_MAGAZINE = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">
<channel>
	<item>
		<title>This Penthouse Is Basically a Hotel Bar with a Bedroom</title>
		<link>https://www.bostonmagazine.com/news/2026/12/10/seaport-penthouse/</link>
		<dc:creator><![CDATA[A Writer]]></dc:creator>
		<pubDate>Thu, 10 Dec 2026 12:00:00 +0000</pubDate>
		<category><![CDATA[Boston Home]]></category>
		<guid isPermaLink="false">https://www.bostonmagazine.com/?p=2938549</guid>
					<description><![CDATA[<p>The first thing the designer noticed was the light [&#8230;]</p>
<p>The post <a href="https://www.bostonmagazine.com/news/2026/12/10/seaport-penthouse/">This Penthouse Is Basically a Hotel Bar with a Bedroom</a> appeared first on <a href="https://www.bostonmagazine.com">Boston Magazine</a>.</p>
]]></description>
	</item>
</channel>
</rss>`;

const ARS = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">
<channel>
            <item>
                <title>NIH director says &quot;Havana syndrome&quot; research was flawed</title>
                <link>https://arstechnica.com/health/2026/12/nih-havana/</link>
                <comments>https://arstechnica.com/health/2026/12/nih-havana/#comments</comments>
                <dc:creator>
                    <![CDATA[A Reporter]]>
                </dc:creator>
                <pubDate>Thu, 10 Dec 2026 22:31:22 +0000</pubDate>
                <guid isPermaLink="true">https://arstechnica.com/health/2026/12/nih-havana/</guid>
                <description>
                        <![CDATA[Another investigation will be conducted outside NIH.]]>
                    </description>
                <content:encoded><![CDATA[<p>Long body that should not be used.</p>]]></content:encoded>
            </item>
</channel>
</rss>`;

const ATOM = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Example</title>
  <link href="https://example.com/" rel="self"/>
  <entry>
    <title type="html">Kafka &amp;amp; Postgres at scale</title>
    <link rel="replies" href="https://example.com/post/1#comments"/>
    <link rel="alternate" type="text/html" href="https://example.com/post/1"/>
    <published>2026-12-10T12:00:00Z</published>
    <updated>2026-12-10T13:00:00Z</updated>
    <summary type="html">&lt;p&gt;How we run &lt;b&gt;streams&lt;/b&gt; &amp;amp; tables.&lt;/p&gt;</summary>
  </entry>
  <entry>
    <title>No rel means alternate</title>
    <link href="https://example.com/post/2"/>
    <updated>2026-12-09T08:00:00Z</updated>
    <content type="html">&lt;p&gt;Body&lt;/p&gt;</content>
  </entry>
</feed>`;

describe("decodeEntities", () => {
  it("decodes named, decimal and hex entities", () => {
    expect(decodeEntities("a &amp; b &lt;c&gt; &quot;d&quot; &apos;e&#39; &#8217; &#x2014; &hellip; &nbsp;")).toBe(
      "a & b <c> \"d\" 'e' ’ — …  ",
    );
  });

  it("leaves unknown entities alone", () => {
    expect(decodeEntities("&bogus; &#xZZ;")).toBe("&bogus; &#xZZ;");
  });
});

describe("cleanText", () => {
  it("unwraps CDATA without decoding inside it, strips tags and collapses space", () => {
    expect(cleanText("  <![CDATA[<p>Hello &amp; <b>bye</b></p>]]>  ")).toBe("Hello & bye");
  });

  it("decodes escaped HTML, then strips it", () => {
    expect(cleanText("&lt;p&gt;Hi &lt;a href=&quot;x&quot;&gt;there&lt;/a&gt;&lt;/p&gt;")).toBe("Hi there");
  });
});

describe("normalizeUrl", () => {
  it("drops tracking parameters and the fragment", () => {
    expect(normalizeUrl("https://www.nytimes.com/a.html?smid=x&partner=rss&emc=rss&utm_source=y&id=3#top")).toBe(
      "https://www.nytimes.com/a.html?id=3",
    );
    expect(normalizeUrl("https://www.wsj.com/articles/x?mod=rss_markets_main")).toBe("https://www.wsj.com/articles/x");
  });

  it("accepts http(s) only", () => {
    expect(normalizeUrl("javascript:alert(1)")).toBeNull();
    expect(normalizeUrl("ftp://example.com/x")).toBeNull();
    expect(normalizeUrl("not a url")).toBeNull();
    expect(normalizeUrl("http://example.com/x")).toBe("http://example.com/x");
  });
});

describe("parseFeed", () => {
  it("reads NYT items, stripping tracking parameters and decoding entities", () => {
    const [a] = parseFeed(NYT, "nyt", FETCHED);
    expect(a).toEqual({
      source: "nyt",
      url: "https://www.nytimes.com/2026/12/10/business/chip-stock.html",
      title: "Chipmaker’s Stock Erases Its Gains",
      summary: "The company’s share price has faced pressure & scrutiny.",
      publishedAt: new Date("2026-12-10T22:39:27Z"),
      points: null,
      commentsUrl: null,
    });
  });

  it("reads WSJ items and drops its mod= parameter", () => {
    const [a] = parseFeed(WSJ, "wsj", FETCHED);
    expect(a.url).toBe("https://www.wsj.com/livecoverage/stock-market-12-10-2026");
    expect(a.title).toBe("Stocks Slide After CPI Data");
    expect(a.publishedAt).toEqual(new Date("2026-12-10T09:58:08Z"));
  });

  it("reads Bloomberg's CDATA titles and descriptions", () => {
    const [a] = parseFeed(BLOOMBERG, "bloomberg", FETCHED);
    expect(a.title).toBe("Economists Extend Rate Predictions Into 2027 & Beyond");
    expect(a.summary).toBe("The central bank will extend its increases, economists predict.");
  });

  it("reads Globe items: CDATA, pubDate over atom:updated, and drops its rss_id and s_campaign parameters", () => {
    const [a] = parseFeed(GLOBE, "globe", FETCHED);
    expect(a).toEqual({
      source: "globe",
      url: "https://www.bostonglobe.com/2026/12/11/metro/redlining-overdose/",
      title: "Overdose rates higher in redlined neighborhoods, study finds",
      summary: "Researchers found neighborhoods with the most redlining had higher rates, where investment wasn’t restricted.",
      publishedAt: new Date("2026-12-11T05:01:00Z"),
      points: null,
      commentsUrl: null,
    });
  });

  it("strips Boston Magazine's HTML, its [&#8230;] and its 'appeared first on' line", () => {
    const [a] = parseFeed(BOSTON_MAGAZINE, "bostonmag", FETCHED);
    expect(a.summary).toBe("The first thing the designer noticed was the light…");
    expect(a.url).toBe("https://www.bostonmagazine.com/news/2026/12/10/seaport-penthouse/");
  });

  it("reads Ars items: entities in titles, CDATA wrapped in whitespace, description over content", () => {
    const [a] = parseFeed(ARS, "ars", FETCHED);
    expect(a.title).toBe('NIH director says "Havana syndrome" research was flawed');
    expect(a.summary).toBe("Another investigation will be conducted outside NIH.");
  });

  it("reads Atom entries: alternate links, published before updated, escaped HTML", () => {
    const [a, b] = parseFeed(ATOM, "ars", FETCHED);
    expect(a.url).toBe("https://example.com/post/1");
    expect(a.title).toBe("Kafka & Postgres at scale");
    expect(a.summary).toBe("How we run streams & tables.");
    expect(a.publishedAt).toEqual(new Date("2026-12-10T12:00:00Z"));
    expect(b.url).toBe("https://example.com/post/2");
    expect(b.summary).toBe("Body");
    expect(b.publishedAt).toEqual(new Date("2026-12-09T08:00:00Z"));
  });

  it("reads dc:date", () => {
    const xml = `<rss><channel><item><title>T</title><link>https://e.com/1</link><dc:date>2026-12-10T01:02:03Z</dc:date></item></channel></rss>`;
    expect(parseFeed(xml, "nyt", FETCHED)[0].publishedAt).toEqual(new Date("2026-12-10T01:02:03Z"));
  });

  it("falls back to the fetch time for missing or bad dates, and clamps future dates to it", () => {
    const xml = `<rss><channel>
      <item><title>No date</title><link>https://e.com/1</link></item>
      <item><title>Bad date</title><link>https://e.com/2</link><pubDate>not a date</pubDate></item>
      <item><title>Future</title><link>https://e.com/3</link><pubDate>Fri, 01 Jan 2027 00:00:00 GMT</pubDate></item>
    </channel></rss>`;
    expect(parseFeed(xml, "nyt", FETCHED).map((a) => a.publishedAt)).toEqual([FETCHED, FETCHED, FETCHED]);
  });

  it("skips items without a title or an http(s) link, and dedupes by URL", () => {
    const xml = `<rss><channel>
      <item><title></title><link>https://e.com/1</link></item>
      <item><title>Script</title><link>javascript:alert(1)</link></item>
      <item><title>Kept</title><link>https://e.com/2?utm_source=a</link></item>
      <item><title>Same story, other feed</title><link>https://e.com/2#x</link></item>
    </channel></rss>`;
    expect(parseFeed(xml, "nyt", FETCHED).map((a) => [a.title, a.url])).toEqual([["Kept", "https://e.com/2"]]);
  });

  it("truncates long summaries to about 280 characters at a word boundary", () => {
    const long = "word ".repeat(100).trim();
    const xml = `<rss><channel><item><title>T</title><link>https://e.com/1</link><description>${long}</description></item></channel></rss>`;
    const { summary } = parseFeed(xml, "nyt", FETCHED)[0];
    expect(summary.length).toBeLessThanOrEqual(281);
    expect(summary.endsWith("word…")).toBe(true);
  });

  it("returns nothing for something that is not a feed", () => {
    expect(parseFeed("<html><body>Blocked</body></html>", "nyt", FETCHED)).toEqual([]);
  });
});

describe("parseHn", () => {
  const json = {
    hits: [
      {
        title: "Show HN: A Kafka thing",
        url: "https://example.com/kafka?utm_source=hn",
        points: 321,
        objectID: "50843242",
        created_at: "2026-12-10T19:44:36Z",
      },
      { title: "Ask HN: What are you reading?", url: null, points: 50, objectID: "50843243", created_at: "2026-12-10T20:00:00Z" },
      { title: "", url: "https://example.com/x", points: 1, objectID: "1", created_at: "2026-12-10T20:00:00Z" },
    ],
  };

  it("reads front-page hits with points and a comments link", () => {
    const [a, b] = parseHn(json, FETCHED);
    expect(a).toEqual({
      source: "hn",
      url: "https://example.com/kafka",
      title: "Show HN: A Kafka thing",
      summary: "",
      publishedAt: new Date("2026-12-10T19:44:36Z"),
      points: 321,
      commentsUrl: "https://news.ycombinator.com/item?id=50843242",
    });
    // Ask HN has no URL: the discussion is the article.
    expect(b.url).toBe("https://news.ycombinator.com/item?id=50843243");
  });

  it("skips hits without a title and tolerates junk", () => {
    expect(parseHn(json, FETCHED)).toHaveLength(2);
    expect(parseHn(null, FETCHED)).toEqual([]);
    expect(parseHn({ hits: "nope" }, FETCHED)).toEqual([]);
  });
});

describe("dedupeByUrl", () => {
  it("keeps the first article for each URL", () => {
    const a = { url: "https://e.com/1", title: "first" };
    const b = { url: "https://e.com/1", title: "second" };
    expect(dedupeByUrl([a, b])).toEqual([a]);
  });
});
