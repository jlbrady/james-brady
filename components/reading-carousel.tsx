"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ageLabel } from "@/lib/domain/reading";
import { readingApiBase } from "@/lib/routing";
import { SOURCE_LABELS, type SourceId } from "@/lib/site/reading";

/**
 * "Picked for you" on the homepage. The page stays static: this fetches the owner-only list
 * from /api/reading (on prep when viewed on the apex) with the session cookie. Anyone else
 * gets 401 and sees made-up placeholder cards, never real article data.
 */

type Item = {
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

type State = { kind: "loading" } | { kind: "locked" } | { kind: "error" } | { kind: "ready"; items: Item[] };

const AUTO_ADVANCE_MS = 6_000;
/** After a swipe or wheel, wait this long before auto-advancing again. */
const IDLE_AFTER_TOUCH_MS = 10_000;

/** Shown blurred to visitors. Made up, so nothing real is in the page. */
const PLACEHOLDER = [
  { source: "Newspaper", title: "A quiet week for the markets, and what comes next", reason: "Markets and economy" },
  { source: "Magazine", title: "Notes on building small tools that last", reason: "Backend and infra" },
  { source: "Forum", title: "What changed around the city this week", reason: "Boston" },
  { source: "Blog", title: "A long read for the weekend", reason: "Wildcard" },
];

const apiBase = () => readingApiBase(window.location.hostname);
const label = (source: string) => SOURCE_LABELS[source as SourceId] ?? source;

const cardClass = "flex w-[min(82%,300px)] flex-none snap-start flex-col gap-2 border border-line bg-bg p-4";

export function ReadingCarousel() {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [edges, setEdges] = useState({ start: true, end: true });
  const track = useRef<HTMLUListElement>(null);
  const hovering = useRef(false);
  const focused = useRef(false);
  const lastTouch = useRef(0);

  useEffect(() => {
    const ctrl = new AbortController();
    fetch(`${apiBase()}/api/reading`, { credentials: "include", cache: "no-store", signal: ctrl.signal })
      .then(async (res) => {
        if (res.status === 401) return setState({ kind: "locked" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const body = (await res.json()) as { items: Item[] };
        setState({ kind: "ready", items: body.items });
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setState({ kind: "error" });
      });
    return () => ctrl.abort();
  }, []);

  const items = state.kind === "ready" ? state.items : [];

  const updateEdges = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  }, []);

  // Keep the prev/next buttons in step with scrolling, resizing and cards leaving.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const ro = new ResizeObserver(updateEdges);
    ro.observe(el);
    el.addEventListener("scroll", updateEdges, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", updateEdges);
    };
  }, [updateEdges, items.length]);

  const step = useCallback((dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const card = el.querySelector("li");
    const width = card ? card.getBoundingClientRect().width + 12 : el.clientWidth;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * width, behavior: reduce ? "auto" : "smooth" });
  }, []);

  // Auto-advance every 6s; paused on hover, focus, a recent swipe, a hidden tab, or reduced motion.
  useEffect(() => {
    if (items.length < 2) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const id = window.setInterval(() => {
      const el = track.current;
      if (!el || reduce.matches || hovering.current || focused.current || document.hidden) return;
      if (Date.now() - lastTouch.current < IDLE_AFTER_TOUCH_MS) return;
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 4) el.scrollTo({ left: 0, behavior: "smooth" });
      else step(1);
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(id);
  }, [items.length, step]);

  function dismiss(item: Item, index: number) {
    setState((s) => (s.kind === "ready" ? { kind: "ready", items: s.items.filter((i) => i.id !== item.id) } : s));
    // Keep keyboard focus in the list: move it to the card that took this one's place.
    requestAnimationFrame(() => {
      const cards = track.current?.querySelectorAll<HTMLElement>("li a[data-title]");
      cards?.[Math.min(index, cards.length - 1)]?.focus();
    });
    // A simple request (no body, no custom headers), so there is no preflight.
    fetch(`${apiBase()}/api/reading/dismiss/${item.id}`, { method: "POST", credentials: "include", keepalive: true })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
      })
      .catch(() =>
        setState((s) =>
          s.kind === "ready" && !s.items.some((i) => i.id === item.id)
            ? { kind: "ready", items: [...s.items.slice(0, index), item, ...s.items.slice(index)] }
            : s,
        ),
      );
  }

  const now = new Date();

  return (
    <section
      className="card"
      aria-labelledby="reading"
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") hovering.current = true;
      }}
      onPointerLeave={() => {
        hovering.current = false;
      }}
      onPointerDown={() => {
        lastTouch.current = Date.now();
      }}
      onWheel={() => {
        lastTouch.current = Date.now();
      }}
      onFocus={() => {
        focused.current = true;
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) focused.current = false;
      }}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="reading" className="kicker text-mut">
          Picked for you
        </h2>
        {items.length > 1 && (
          <div className="flex gap-2">
            <button type="button" className="btn-sm" aria-label="Previous articles" disabled={edges.start} onClick={() => step(-1)}>
              ←
            </button>
            <button type="button" className="btn-sm" aria-label="Next articles" disabled={edges.end} onClick={() => step(1)}>
              →
            </button>
          </div>
        )}
      </div>

      {state.kind === "loading" && (
        <ul aria-busy="true" aria-label="Loading" className="mt-3 flex gap-3 overflow-hidden">
          {[0, 1, 2].map((i) => (
            <li key={i} className={`${cardClass} animate-pulse`}>
              <span className="h-3 w-16 bg-panel" />
              <span className="h-5 w-full bg-panel" />
              <span className="h-5 w-3/4 bg-panel" />
              <span className="mt-6 h-3 w-24 bg-panel" />
            </li>
          ))}
        </ul>
      )}

      {state.kind === "locked" && (
        <div className="relative mt-3">
          <p className="sr-only">Private reading list.</p>
          <ul aria-hidden="true" className="pointer-events-none flex gap-3 overflow-hidden blur-sm select-none">
            {PLACEHOLDER.map((p) => (
              <li key={p.title} className={cardClass}>
                <span className="kicker text-mut">{p.source}</span>
                <span className="font-display text-lg leading-snug">{p.title}</span>
                <span className="text-sm font-medium text-accent">{p.reason}</span>
                <span className="mt-auto text-sm text-mut">2h ago</span>
              </li>
            ))}
          </ul>
          <div className="absolute inset-0 grid place-items-center">
            <p className="border border-line bg-bg px-4 py-2.5 text-center">
              <span className="font-semibold">Private</span>
              <span className="text-mut"> · </span>
              <a href={`${apiBase()}/api/auth/signin`} className="text-sm">
                Sign in
              </a>
            </p>
          </div>
        </div>
      )}

      {state.kind === "error" && <p className="mt-3 text-mut">Couldn&apos;t load the reading list just now.</p>}

      {state.kind === "ready" && items.length === 0 && <p className="mt-3 text-mut">Nothing new yet.</p>}

      {state.kind === "ready" && items.length > 0 && (
        <ul
          ref={track}
          aria-label="Picked for you"
          className="-mx-1 mt-3 flex snap-x snap-mandatory scroll-px-1 gap-3 overflow-x-auto px-1 pb-3 [scrollbar-width:thin]"
        >
          {items.map((item, index) => (
            <li key={item.id} className={cardClass}>
              <div className="flex items-start justify-between gap-2">
                <span className="kicker pt-1 text-mut">{label(item.source)}</span>
                <button
                  type="button"
                  aria-label={`Not interested: ${item.title}`}
                  title="Not interested"
                  className="-mt-2 -mr-2 grid size-11 flex-none cursor-pointer place-items-center text-xl leading-none text-mut hover:text-ink"
                  onClick={() => dismiss(item, index)}
                >
                  ×
                </button>
              </div>
              <a
                data-title
                href={`${apiBase()}/api/reading/click/${item.id}`}
                target="_blank"
                rel="noopener"
                className="font-display text-lg leading-snug text-ink no-underline hover:text-accent hover:underline"
              >
                {item.title}
              </a>
              <span className="text-sm font-medium text-accent">{item.reason}</span>
              <p className="mt-auto flex flex-wrap gap-x-2 pt-2 text-sm text-mut">
                <span>{ageLabel(new Date(item.publishedAt), now)}</span>
                {item.points !== null && <span>· {item.points} points</span>}
                {item.commentsUrl && (
                  <a href={item.commentsUrl} target="_blank" rel="noopener" className="text-mut hover:text-ink">
                    · comments
                  </a>
                )}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
