import type { Metadata } from "next";
import { band, wrap } from "@/components/layout";
import { PROJECTS, type Project, type ProjectStatus } from "@/lib/site/projects";

export const metadata: Metadata = {
  title: "Projects",
  description: "Things James Brady has built.",
  alternates: { canonical: "/projects" },
};

const STATUS: Record<ProjectStatus, { label: string; dot: string }> = {
  live: { label: "Live", dot: "bg-accent" },
  "in progress": { label: "In progress", dot: "border border-mut" },
  private: { label: "Private", dot: "bg-mut" },
};

function Status({ status }: { status: ProjectStatus }) {
  const s = STATUS[status];
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-mut">
      <span aria-hidden className={`size-2 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}

function Links({ links }: Pick<Project, "links">) {
  const list = [
    links.live && { href: links.live, label: new URL(links.live).host },
    ...(links.repos ?? []).map((r) => ({ href: r.url, label: r.label })),
    links.writeup && { href: links.writeup, label: "Write-up" },
  ].filter((l): l is { href: string; label: string } => !!l);
  if (list.length === 0) return <p className="text-sm text-mut">No public link yet.</p>;
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 font-medium">
      {list.map((l) => (
        <li key={l.href}>
          <a href={l.href}>{l.label} ↗</a>
        </li>
      ))}
    </ul>
  );
}

export default function Projects() {
  return (
    <main className={band}>
      <div className={`${wrap} max-w-[900px]`}>
        <h1 className="font-display text-[clamp(36px,6vw,56px)] leading-[1.02] tracking-[-0.03em]">Projects</h1>
        <ol className="mt-8 border-t border-ink">
          {PROJECTS.map((p) => (
            <li key={p.slug} className="border-b border-line last:border-b-0">
              <article id={p.slug} aria-labelledby={`${p.slug}-name`} className="grid scroll-mt-4 gap-3 py-6">
                <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <h2 id={`${p.slug}-name`} className="font-display text-[26px] leading-tight tracking-tight">
                    {p.name}
                  </h2>
                  <Status status={p.status} />
                </header>
                <p className="font-medium">{p.tagline}</p>
                <p className="max-w-[65ch] text-mut">{p.description}</p>
                <ul aria-label="Built with" className="flex flex-wrap gap-1.5">
                  {p.tech.map((t) => (
                    <li key={t} className="kicker bg-panel px-2 py-1 text-mut">
                      {t}
                    </li>
                  ))}
                </ul>
                <Links links={p.links} />
              </article>
            </li>
          ))}
        </ol>
      </div>
    </main>
  );
}
