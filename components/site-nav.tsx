"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { publicPath } from "@/lib/routing";

/** The public site's sections. The first entry is the wordmark; add sections after it. */
export const SITE_NAV = [
  { href: "/", label: "James Brady" },
  { href: "/projects", label: "Projects" },
  { href: "https://prep.jamesbrady.dev", label: "Prep" },
  { href: "https://planes.jamesbrady.dev", label: "Overhead" },
] as const;

/** Matches components/nav.tsx: same rule, link styles and active underline. */
export function SiteNav() {
  // Prerendered as /site/..., seen in the browser without /site: normalise so both agree.
  const path = publicPath(usePathname());
  const list = useRef<HTMLUListElement>(null);
  const [home, ...sections] = SITE_NAV;
  // On a phone the bar scrolls sideways; keep the current page in view.
  useEffect(() => {
    const ul = list.current;
    const current = ul?.querySelector<HTMLElement>("[aria-current=page]");
    if (ul && current) ul.scrollLeft = current.offsetLeft - (ul.clientWidth - current.offsetWidth) / 2;
  }, [path]);
  return (
    <header className="px-[max(5vw,16px)]">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-x-8 border-b border-ink max-[700px]:gap-y-0">
        <Link
          href={home.href}
          aria-current={path === "/" ? "page" : undefined}
          className="py-4 font-display text-lg font-semibold tracking-tight text-ink no-underline max-[700px]:pb-1"
        >
          {home.label}
        </Link>
        <nav aria-label="Main" className="min-w-0 max-[700px]:w-full">
          <ul ref={list} className="relative flex gap-6 overflow-x-auto [scrollbar-width:none]">
            {sections.map((n) => {
              const active = path === n.href || path.startsWith(`${n.href}/`);
              return (
                <li key={n.href} className="flex-none">
                  <Link
                    href={n.href}
                    aria-current={active ? "page" : undefined}
                    className={`block border-b-2 py-3.5 text-[15px] font-medium whitespace-nowrap no-underline ${active ? "border-ink text-ink" : "border-transparent text-mut hover:text-ink"}`}
                  >
                    {n.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}
