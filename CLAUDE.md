# Prep tracker

Personal site for tracking interview prep and a job search. One owner.

## Conventions
- Stack: Next.js App Router, TypeScript strict, Tailwind, Drizzle + Postgres, Auth.js (GitHub, one allowlisted account), Vercel.
- Every date uses America/New_York. Store days as YYYY-MM-DD strings. Never use server-local time.
- Domain logic (day status, streak, stats, redo due dates, gates) lives in lib/domain as pure functions with Vitest tests. Write the tests first.
- Everything is private except /u/[slug] when the public page is switched on.
- Phone-first. Logging today must take two taps.
- UI and email copy is calm and encouraging. Never shame a missed day.

## Workflow
- Work one milestone at a time from PLAN.md, in checklist order.
- Run lint, typecheck and tests before every commit.
- Ask before adding any dependency PLAN.md does not name.
- Stop after each checklist group and say what to check on a phone.
