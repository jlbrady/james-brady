import { GAMES, playLabel } from "@/lib/site/games";

/**
 * Plain anchors in the same tab, on purpose: a real tap on a web URL lets iOS and Android
 * open the app that claims it (see lib/site/games.ts). No next/link, no script navigation.
 */
export function GameTiles() {
  return (
    <ul className="mt-3 grid grid-cols-2 gap-3 min-[700px]:grid-cols-4">
      {GAMES.map((g) => (
        <li key={g.slug} className="flex">
          <a
            href={g.url}
            aria-label={playLabel(g)}
            className="group flex min-h-[44px] w-full flex-col gap-3 border border-line bg-bg p-3.5 text-ink no-underline hover:border-ink hover:bg-panel hover:text-ink"
          >
            <span className="flex items-start justify-between">
              <span
                aria-hidden="true"
                className="grid size-9 place-items-center bg-ink font-display text-lg leading-none text-white group-hover:bg-accent"
              >
                {g.name[0]}
              </span>
              <span aria-hidden="true" className="text-mut">
                ↗
              </span>
            </span>
            <span>
              <span className="block font-display text-lg leading-tight font-semibold tracking-tight">{g.name}</span>
              <span className="mt-0.5 block text-sm text-mut">{g.subtitle}</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
