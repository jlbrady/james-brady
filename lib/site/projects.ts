/** Everything on /projects and the home page's featured list comes from this file. */

export type ProjectStatus = "live" | "in progress" | "private";

export type Project = {
  /** Used as the #anchor on /projects. Lowercase letters, digits and dashes. */
  slug: string;
  name: string;
  tagline: string;
  /** Two or three sentences. */
  description: string;
  tech: string[];
  /** repos: one entry per public repository, each with a short label. */
  links: { live?: string; repos?: { label: string; url: string }[]; writeup?: string };
  status: ProjectStatus;
  featured: boolean;
};

export const PROJECTS: Project[] = [
  {
    slug: "silly-sports-dash",
    name: "Silly Sports Dash",
    tagline: "A dashboard for my sports prediction-market research.",
    description:
      "It prices Kalshi contracts against a fair value taken from a sharp sportsbook, and flags where the two disagree. It then paper-trades those edges, so I can see whether they hold up before risking anything.",
    tech: [
      "Python",
      "FastAPI",
      "SQLAlchemy",
      "SQLite",
      "WebSockets",
      "pytest",
      "Docker",
      "Next.js",
      "TypeScript",
      "Material UI",
      "Kalshi API",
    ],
    links: {
      live: "https://sports.jamesbrady.dev",
      repos: [
        { label: "Frontend source", url: "https://github.com/jlbrady/Sports-app-dash" },
        { label: "Research backend source", url: "https://github.com/jlbrady/novig-fair-value-research" },
      ],
    },
    status: "live",
    featured: true,
  },
  {
    slug: "interview-prep-tracker",
    name: "Interview prep tracker",
    tagline: "The app I use to run my interview prep and job search.",
    description:
      "It tracks daily practice, mock interviews and a job pipeline, and sends reminder emails on a schedule. It's private to me, so the live site needs sign-in, but the code is public.",
    tech: ["Next.js 16", "TypeScript", "Tailwind", "Drizzle", "Postgres", "Auth.js", "Vercel Cron", "Resend", "Vitest"],
    links: { live: "https://prep.jamesbrady.dev", repos: [{ label: "Source", url: "https://github.com/jlbrady/james-brady" }] },
    status: "live",
    featured: true,
  },
  {
    slug: "overhead",
    name: "Overhead",
    tagline: "What plane am I looking at, and where is it going?",
    description:
      "I point the dial the way I'm facing, and it lists the planes in that part of the sky with their airline, route and where to look. It filters live ADS-B positions by distance, view and height above the horizon, and flags routes the plane clearly isn't flying, since callsign databases go stale.",
    tech: ["Python", "FastAPI", "httpx", "pytest", "TypeScript", "Vite", "Tailwind", "Leaflet", "Vercel"],
    links: { live: "https://planes.jamesbrady.dev", repos: [{ label: "Source", url: "https://github.com/jlbrady/overhead" }] },
    status: "live",
    featured: true,
  },
];

/** Up to three featured projects, in file order. */
export function featuredProjects(list: Project[] = PROJECTS): Project[] {
  return list.filter((p) => p.featured).slice(0, 3);
}
