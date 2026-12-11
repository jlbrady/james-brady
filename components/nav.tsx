"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

export const NAV = [
  { href: "/", label: "Tracker" },
  { href: "/mocks", label: "Mocks" },
  { href: "/evidence", label: "Evidence" },
  { href: "/stories", label: "Stories" },
  { href: "/pipeline", label: "Pipeline" },
  { href: "/companies", label: "Companies" },
  { href: "/settings", label: "Settings" },
] as const;

export function Nav() {
  const path = usePathname();
  const list = useRef<HTMLUListElement>(null);
  // On a phone the bar scrolls sideways; keep the current page in view.
  useEffect(() => {
    const ul = list.current;
    const current = ul?.querySelector<HTMLElement>("[aria-current=page]");
    if (ul && current) ul.scrollLeft = current.offsetLeft - (ul.clientWidth - current.offsetWidth) / 2;
  }, [path]);
  return (
    <nav aria-label="Main" className="border-b border-line bg-[#0e1a4a]">
      <ul ref={list} className="relative mx-auto flex max-w-[1240px] gap-1 overflow-x-auto px-[max(5vw,16px)] py-2 text-[15px] [scrollbar-width:none]">
        {NAV.map((n) => {
          const active = n.href === "/" ? path === "/" : path.startsWith(n.href);
          return (
            <li key={n.href} className="flex-none">
              <Link
                href={n.href}
                aria-current={active ? "page" : undefined}
                className={`block rounded-lg px-3 py-2 whitespace-nowrap no-underline ${active ? "bg-panel font-bold text-full" : "text-mut"}`}
              >
                {n.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
