/**
 * The "My games" tiles on the homepage. Each is a plain web link: on a phone the OS hands
 * it to the app when the app claims the path (iOS Universal Links, Android App Links).
 *
 * Checked 2026-12-11 against nytimes.com/.well-known/apple-app-site-association: the NYT
 * Games app (com.magmic.NYTCrosswords09) claims /games/wordle/*, /games/connections and
 * /crosswords/game/mini exactly, and no other NYT app claims them. Keep these paths as
 * they are: a trailing slash on Connections or Mini would fall outside the claim.
 * krillion.io has no association file, so it is web only.
 */

export type Game = {
  slug: string;
  name: string;
  /** One line under the name. */
  subtitle: string;
  url: string;
  /** The app that may open this link instead of the browser, or null for web only. */
  app: "NYT Games" | null;
};

export const GAMES: Game[] = [
  {
    slug: "wordle",
    name: "Wordle",
    subtitle: "NYT · Daily word guess",
    url: "https://www.nytimes.com/games/wordle/index.html",
    app: "NYT Games",
  },
  {
    slug: "connections",
    name: "Connections",
    subtitle: "NYT · Group the 16",
    url: "https://www.nytimes.com/games/connections",
    app: "NYT Games",
  },
  {
    slug: "mini",
    name: "Mini Crossword",
    subtitle: "NYT · 5×5 crossword",
    url: "https://www.nytimes.com/crosswords/game/mini",
    app: "NYT Games",
  },
  {
    slug: "krillion",
    name: "Krillion",
    subtitle: "Daily rarity trivia",
    url: "https://krillion.io/",
    app: null,
  },
];

/** The tile's accessible name. */
export function playLabel(game: Pick<Game, "name" | "app">): string {
  return game.app ? `Play ${game.name} (opens the ${game.app} app if installed)` : `Play ${game.name}`;
}
