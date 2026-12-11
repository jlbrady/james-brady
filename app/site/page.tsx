import type { Metadata } from "next";
import Link from "next/link";
import { band, wrap } from "@/components/layout";
import { ReadingCarousel } from "@/components/reading-carousel";
import { GameTiles } from "@/components/site-games";
import { ELSEWHERE } from "@/lib/site/profile";
import { featuredProjects } from "@/lib/site/projects";

export const metadata: Metadata = { alternates: { canonical: "/" } };

/** A short stack of sections. Add new ones (writing, interests) as more .card sections. */
export default function Home() {
  const featured = featuredProjects();
  return (
    <main className={band}>
      <div className={`${wrap} grid max-w-[900px] gap-10`}>
        <header>
          <h1 className="font-display text-[clamp(44px,9vw,84px)] leading-[1.02] tracking-[-0.03em]">James Brady</h1>
          <p className="mt-4 max-w-[60ch] text-lg text-mut">
            Software engineer focused on full stack systems and the tooling around them. Currently building things in Python
            and TypeScript and exploring prediction markets.
          </p>
        </header>

        <section className="card" aria-labelledby="games">
          <h2 id="games" className="kicker text-mut">
            My games
          </h2>
          <GameTiles />
        </section>

        <ReadingCarousel />

        <section className="card" aria-labelledby="elsewhere">
          <h2 id="elsewhere" className="kicker text-mut">
            Elsewhere
          </h2>
          <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-[17px] font-medium">
            <li>
              <Link href="/projects">Projects</Link>
            </li>
            {ELSEWHERE.map((l) => (
              <li key={l.label}>
                <a href={l.href}>{l.label}</a>
              </li>
            ))}
          </ul>
        </section>

        {featured.length > 0 && (
          <section className="card" aria-labelledby="featured">
            <h2 id="featured" className="kicker text-mut">
              Projects
            </h2>
            <ul className="mt-3 grid gap-4">
              {featured.map((p) => (
                <li key={p.slug}>
                  <Link href={`/projects#${p.slug}`} className="font-display text-[22px] tracking-tight text-ink hover:text-accent">
                    {p.name}
                  </Link>
                  <p className="text-mut">{p.tagline}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}
