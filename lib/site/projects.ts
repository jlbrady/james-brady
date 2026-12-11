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
  links: { live?: string; repo?: string; writeup?: string };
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
    tech: ["Python"],
    links: { live: "https://sillysportsdash.com/" },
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
    links: { live: "https://prep.jamesbrady.dev", repo: "https://github.com/jlbrady/james-brady" },
    status: "live",
    featured: true,
  },
];

/** Up to three featured projects, in file order. */
export function featuredProjects(list: Project[] = PROJECTS): Project[] {
  return list.filter((p) => p.featured).slice(0, 3);
}
