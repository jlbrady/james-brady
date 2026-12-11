# Prep tracker

Personal site for tracking interview prep and a job search. One owner.

## Conventions
- Stack: Next.js App Router, TypeScript strict, Tailwind, Drizzle + Postgres, Auth.js (GitHub, one allowlisted account), Vercel.
- Every date uses America/New_York. Store days as YYYY-MM-DD strings. Never use server-local time.
- Domain logic (day status, streak, stats, redo due dates, gates) lives in lib/domain as pure functions with Vitest tests. Write the tests first.
- Everything on prep is private except /u/[slug]; jamesbrady.dev is the public site and its pages never touch auth or the DB, so they stay static. The one exception: the homepage's "Picked for you" carousel is a client component that calls the owner-only /api/reading routes on prep (credentialed CORS); visitors get a 401 and placeholder cards.
- proxy.ts routes by host via lib/routing.ts: public pages live under app/site/ and are served at jamesbrady.dev without the /site prefix (site.localhost:3000 in dev).
- Phone-first. Logging today must take two taps.
- UI and email copy is calm and encouraging. Never shame a missed day.

## Workflow
- Work one milestone at a time from private/PLAN.md, in checklist order. private/ is git-ignored and local only:
  the plan, target companies (private/seed.json) and anything else job-search specific stay there, never in
  tracked files, because this repo is public. Use made-up names (Acme, Globex) in tests.
- Run lint, typecheck and tests before every commit.
- Ask before adding any dependency private/PLAN.md does not name.
- Stop after each checklist group and say what to check on a phone.
