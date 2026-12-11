# Prep tracker website: build plan for Claude Code

Dec 10, 2026 · @Someone

Build a private tracker for interview prep and the job search on your own domain. Ship a working MVP by Dec 13, 2026 so Phase 1 starts Dec 14, 2026 on the site, then add features only after each day's prep is logged. The site ports the existing Phase 1 tracker, then adds reminders, a public accountability page, confidence evidence and a job pipeline.

## Goal and ground rules

The site makes showing up visible and turns practice into evidence of readiness, so applying starts on a schedule instead of waiting until it feels right. It is a tool for the prep, not a replacement for it: past self-study stalled after a few days, and building a tracker is an easy way to feel productive while avoiding problems.

| Measure | Target by Sun Jan 24, 2027 |
| --- | --- |
| Days shown up | 22 of 26 planned weekdays, never two misses in a row |
| Coding problems worked | 58 of 58; redo list under 5 |
| System design | 14 of 14 topics; 2 or more timed rounds scored |
| Outside check | A real mock or the Formation Diagnostic booked for the week of Jan 25 |
| Job search | First applications sent to companies with no LeetCode rounds (Gate A below) |

**Ground rules for the build:**

1. **Prep starts Mon Dec 14, site or no site.** Until the site is live, the existing Phase 1 artifact tracker is the fallback; its data gets imported later.
2. **MVP by Sun Dec 13, about 6 to 8 hours.** Anything not needed to log a day and tick off a problem is cut from M0.
3. **Build only after the day's prep session is logged.** At most 60 minutes a day and 5 hours a week during Phase 1.
4. **Building the site never counts as a prep session.**
5. **Ship small.** Each milestone deploys on its own; nothing waits on a later one.

## Roadmap

&#91;embedded content: roadmap · prep phases, build milestones, apply gates\]

M0 is the only hard deadline. M1 to M3 run alongside Phase 1, and the outside mock in the week of Jan 25 opens Gate B and Phase 2.

## Stack and hosting

Default to a stack you already use daily, so the build takes hours, not weeks. Every choice below can be swapped; the plan does not depend on any one vendor.

| Layer | Default | Why |
| --- | --- | --- |
| App | Next.js (App Router), TypeScript in strict mode, React | Your day-job stack; server actions keep the app and API in one repo |
| Styling | Tailwind CSS, keeping the Phase 1 tracker's navy, yellow and teal palette and Red Hat fonts | Carries over the look you already have |
| Database | Postgres (Neon or Supabase) through Drizzle ORM | Relational data, migrations kept in the repo |
| Sign-in | Auth.js with GitHub, allowlisting only your GitHub account | One owner, no passwords to manage |
| Hosting | Vercel, at a subdomain such as prep.yourdomain.com | Preview deploys per branch, built-in cron |
| Scheduled jobs | Vercel Cron calling /api/cron/\* routes | Reminder and weekly emails |
| Email | Resend, or any SMTP provider | Reminders and the optional partner summary |
| Tests | Vitest for date and streak logic; one Playwright smoke test | The streak must never be wrong |

All three hosted services have free tiers that fit one user; check current limits when signing up.

**Rules Claude Code must follow:**

- Every date calculation uses America/New\_York. Days are stored as `YYYY-MM-DD` strings in Eastern time, never as server-local timestamps.
- Business logic (day status, streak, stats, redo due dates, gate progress) lives in `lib/domain/` as pure functions with tests, separate from the UI.
- Private by default. The only page readable without signing in is the public accountability page, and only when switched on.
- Phone-first layout: logging a day must take two taps.

**If you would rather practise Python:** FastAPI with Jinja templates and HTMX on Fly.io or Cloud Run works too. It is slower to ship by Sunday, so it is not the default.

## Milestones

M0 is a straight port of the Phase 1 tracker and is the only milestone with a hard deadline. M1 to M3 are built in the timeboxed hour after each day's prep.

### M0: port the tracker (Dec 11 to 13)

- [ ] Repo scaffold: lint, typecheck, Vitest, GitHub Actions running all three on every push
- [ ] Sign-in restricted to your GitHub account
- [ ] Schema, migrations and seed from the Seed data section (start date Dec 14, end Jan 24, four holidays)
- [ ] Today panel: log any selected day as Full session or Minimum (25 min), or clear it
- [ ] Banners: pre-start note before Dec 14, "never miss twice" nudge after a missed weekday, logged, phase done
- [ ] 6 by 7 calendar grid with the same states as the tracker: full, minimum, missed weekday, optional weekend, holiday
- [ ] Stats: weekday streak (weekends, holidays and an unlogged today never break it), days shown up vs planned, problems worked of 58, design topics of 14
- [ ] Week view: problems with LeetCode links and Solved / Needed help buttons, design checkboxes with reading links, Sunday check-in text box
- [ ] Redo list: problems marked Needed help, due 2 days after the attempt, with a Re-solved button
- [ ] Import route that accepts the artifact tracker's JSON `{days, probs, sd, notes}`
- [ ] Deployed on your domain and checked on your phone

**Done when:** logging today takes two taps on a phone, and the streak tests pass for weekends, holidays, an unlogged today and a missed weekday.

### M1: accountability (Dec 14 to 27, timeboxed)

- [ ] Evening reminder email on planned weekdays when today is not logged
- [ ] One-tap "log a minimum" link in that email (signed, single use, expires at midnight ET)
- [ ] Morning-after-a-miss email with the smallest next step
- [ ] Structured Sunday check-in: went well, stuck, next week, three 1 to 5 confidence ratings; Sunday evening reminder
- [ ] Public accountability page with an on/off switch
- [ ] Optional weekly summary email to one accountability partner
- [ ] Per attempt: minutes taken and whether you talked out loud

### M2: confidence evidence (Dec 28 to Jan 10)

- [ ] Mock interview log with rubric scores (coding, design, behavioral)
- [ ] Evidence board: the metrics in the Confidence section, with trend charts
- [ ] Readiness gates with progress toward each criterion
- [ ] Story bank for behavioral answers, including the story for your time away from work

### M3: job pipeline (Jan 11 to 24)

- [ ] Companies table seeded from the low-LeetCode research, with tier, LeetCode risk, interview format and evidence
- [ ] Applications board: Target, Applied, Recruiter call, Technical, Onsite or trial, Offer, Closed
- [ ] Per application: the five recruiter questions on interview format as a checklist
- [ ] Weekly application target, shown once Gate A opens
- [ ] Phase 2 tasks: calm.rocks waitlist, Formation Diagnostic, the end-of-phase mock

**Later, only if wanted:** spaced repetition beyond the 2-day redo, a Phase 2 plan builder, import from LeetCode.

## Accountability features

Each feature goes after the known failure mode: a bad day turns into a lost week. The site nudges at the moment of a slip, makes the smallest step one tap away, and lets someone else see the record.

| Feature | When it fires | What it does |
| --- | --- | --- |
| Evening nudge | 7:30 pm ET on a planned weekday that is not logged | Email: "25 minutes still counts", with a one-tap link to log a minimum and the next unsolved problem |
| Never miss twice | 8 am ET the morning after a missed planned weekday | Email naming one problem to open now; same banner on the site |
| Sunday check-in | Sunday 6 pm ET | Email linking to the check-in form; the week view shows it as open until filled |
| Redo due | On the Today panel every day | Lists re-solves due today, oldest first |
| Public page | Always, once switched on | Read-only page at /u/your-slug: calendar, days shown up, problems and design counts; never notes or check-ins |
| Partner summary | Sunday 8 pm ET, opt-in | Short email to one person: days shown up this week, problems worked, mocks done |

**Tone rules for every message and banner:** calm and factual. A miss is shown as a fact, never with alarm words or red warnings. Lead the public page with days shown up rather than the streak, so one missed day does not wipe out the visible record.

Reminder times, the public slug and the partner's email are settings, not code.

## Confidence and readiness

Confidence comes from evidence you can see. The site turns attempts and mocks into a few numbers, and opens three apply gates by tier instead of one "ready" moment far in the future.

**Evidence board (M2):**

| Metric | Comes from | Shown as |
| --- | --- | --- |
| Mediums solved without help in 25 minutes or less, last 10 tries | Attempts | Count, e.g. "7 of 10" |
| Median minutes per medium | Attempts | Line by week |
| Redo re-solve rate | Attempts | Percent |
| Timed design rounds and their scores | Mocks | List with average |
| Self-rated confidence: coding, design, behavioral | Sunday check-ins | Three lines by week, 1 to 5 |
| Behavioral stories ready | Story bank | Count of 5 |

**Mock rubric, scored 1 to 4 per row:**

| Round | Rows |
| --- | --- |
| Coding | Communication, problem solving, code quality, testing |
| System design | Requirements, high-level design, deep dive, tradeoffs |
| Behavioral | Structure (STAR), specifics, impact, reflection |

**Apply gates (defaults, editable in settings):**

| Gate | Opens applications to | Criteria | Earliest |
| --- | --- | --- | --- |
| A | Loops with no LeetCode: PostHog, Hightouch, Fly.io, Automattic, Doist, and December HN listings such as Brokurz and Leny | 12 days shown up; the one-page Wayfair Kafka design write-up done; 5 stories ready, including the one for your time away; resume updated | Week 4, about Jan 4 |
| B | Light algorithm content: Shopify, Stripe, GitLab, Zapier, Grafana Labs, Nava | Phase 1 done; 45 of 58 problems solved without help or re-solved; 2 timed design rounds averaging 3 or more; one outside mock done | Late January |
| C | Algorithm-heavy loops: Big Tech, Ramp, Plaid and similar | Phase 2 program under way, with its own targets | Phase 2 |

Gate A deliberately opens before Phase 1 ends. Those loops test the practical work you did for 7 years, and a real recruiter call builds confidence faster than another week of practice. The company names come from the low-LeetCode research of Dec 10; each still needs a check that it is hiring.

## Data model and routes

Ten tables cover every milestone; M0 needs only the first five plus settings. A problem's status is its latest attempt, so history is never overwritten.

| Table | Key fields | Milestone |
| --- | --- | --- |
| plan\_items | id, kind (problem or design), week 1 to 6, position, slug, title, difficulty (E or M), url | M0 |
| day\_logs | date (YYYY-MM-DD, ET) primary key, kind (full or min), minutes, note | M0 |
| attempts | id, plan\_item\_id, date, outcome (solved, needed\_help, resolved), minutes, out\_loud, notes | M0; minutes and out\_loud in M1 |
| design\_done | plan\_item\_id, done\_on | M0 |
| checkins | week, went\_well, stuck, next, conf\_coding, conf\_design, conf\_behavioral (1 to 5) | M0 as text; ratings in M1 |
| settings | start\_date, end\_date, holidays, timezone, reminder times, public\_slug, public\_enabled, partner\_email, gate criteria | M0 |
| mocks | id, date, kind, source (self, peer, interviewing.io, Formation), duration\_min, rubric scores, overall, notes | M2 |
| stories | id, title, tags, situation, task, action, result, ready | M2 |
| companies | id, name, tier (A, B, C), leetcode\_risk, format, evidence, url, notes | M3 |
| applications | id, company\_id, role, url, source, stage, applied\_on, next\_step, next\_step\_on, recruiter\_answers, notes | M3 |

**Derived rules (pure functions with tests):**

- Day status: logged full or min; holiday; weekend (optional); future; missed (a past planned weekday with no log).
- Streak: count back from today over planned weekdays; weekends, holidays and an unlogged today are skipped, the first missed planned weekday stops the count.
- Redo due: a needed\_help attempt is due 2 days later and leaves the list when a later attempt is solved or resolved.

**Import from the artifact tracker:** `days` copies as is; `probs` 1 becomes solved, 2 needed\_help, 3 resolved (each dated on import day); `sd` becomes design\_done; `notes.w1` to `w6` become each week's check-in text.

**Routes:**

| Route | Purpose | Milestone |
| --- | --- | --- |
| / | Today panel, calendar, stats, banner | M0 |
| /plan and /plan/\[week\] | Six weeks with problems, design items, check-in | M0 |
| /redo | Redo list | M0 |
| /settings and /import | Dates, holidays, reminders, public page, JSON import | M0 |
| /api/cron/\* | Evening nudge, morning-after, Sunday check-in, partner summary | M1 |
| /u/\[slug\] | Public accountability page | M1 |
| /mocks, /evidence, /stories | Mock log, evidence board and gates, story bank | M2 |
| /pipeline and /companies | Applications board and company list | M3 |

## Seed data

This is the Phase 1 plan exactly as the current tracker has it: Mon Dec 14, 2026 to Sun Jan 24, 2027, with Dec 24, Dec 25, Dec 31 and Jan 1 as planned days off. Save the CSV as `seed/plan.csv`. A problem's URL is `https://leetcode.com/problems/<slug>/`.

| Week | Dates | Focus | Note shown on the week |
| --- | --- | --- | --- |
| 1 | Dec 14 to 20 | Arrays, hashing and two pointers | Easy ones first. This week is about showing up, not speed. |
| 2 | Dec 21 to 27 | Sliding window and stacks | Holiday week. Three sessions is a win. |
| 3 | Dec 28 to Jan 3 | Binary search and linked lists | Holiday week. Three sessions is a win. |
| 4 | Jan 4 to 10 | Trees and heaps | Back to full weeks. Start timing yourself: 25 minutes per problem. |
| 5 | Jan 11 to 17 | Graphs and backtracking | The hardest week. Lean on the redo list and do not skip the minimum days. |
| 6 | Jan 18 to 24 | Intervals, greedy, first DP, full mock | Finish line: one timed coding round and one timed design round, out loud. |

```csv
week,kind,id,title,difficulty,url
1,problem,contains-duplicate,Contains Duplicate,E,
1,problem,valid-anagram,Valid Anagram,E,
1,problem,two-sum,Two Sum,E,
1,problem,group-anagrams,Group Anagrams,M,
1,problem,top-k-frequent-elements,Top K Frequent Elements,M,
1,problem,product-of-array-except-self,Product of Array Except Self,M,
1,problem,longest-consecutive-sequence,Longest Consecutive Sequence,M,
1,problem,valid-palindrome,Valid Palindrome,E,
1,problem,two-sum-ii-input-array-is-sorted,Two Sum II,M,
1,problem,3sum,3Sum,M,
1,problem,container-with-most-water,Container With Most Water,M,
1,design,sd1,"Learn the delivery framework: requirements, entities, API, high-level design, deep dives",,https://www.hellointerview.com/learn/system-design/in-a-hurry/delivery
1,design,sd2,"Back-of-envelope estimates: requests per second, storage, bandwidth",,https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
1,design,sd3,"Write up one Kafka system you built at Wayfair in that format, one page",,
2,problem,best-time-to-buy-and-sell-stock,Best Time to Buy and Sell Stock,E,
2,problem,longest-substring-without-repeating-characters,Longest Substring Without Repeating Characters,M,
2,problem,longest-repeating-character-replacement,Longest Repeating Character Replacement,M,
2,problem,permutation-in-string,Permutation in String,M,
2,problem,valid-parentheses,Valid Parentheses,E,
2,problem,min-stack,Min Stack,M,
2,problem,evaluate-reverse-polish-notation,Evaluate Reverse Polish Notation,M,
2,problem,daily-temperatures,Daily Temperatures,M,
2,design,sd4,"Core concepts: load balancing, caching, CDNs",,https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
2,design,sd5,"Consistency vs availability, and when it actually matters",,
3,problem,binary-search,Binary Search,E,
3,problem,search-a-2d-matrix,Search a 2D Matrix,M,
3,problem,koko-eating-bananas,Koko Eating Bananas,M,
3,problem,find-minimum-in-rotated-sorted-array,Find Minimum in Rotated Sorted Array,M,
3,problem,search-in-rotated-sorted-array,Search in Rotated Sorted Array,M,
3,problem,reverse-linked-list,Reverse Linked List,E,
3,problem,merge-two-sorted-lists,Merge Two Sorted Lists,E,
3,problem,linked-list-cycle,Linked List Cycle,E,
3,problem,reorder-list,Reorder List,M,
3,problem,remove-nth-node-from-end-of-list,Remove Nth Node From End of List,M,
3,design,sd6,"Databases: SQL vs NoSQL, indexes, replication, sharding",,https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
3,design,sd7,"Queues and streams: Kafka vs a simple queue",,
4,problem,invert-binary-tree,Invert Binary Tree,E,
4,problem,maximum-depth-of-binary-tree,Maximum Depth of Binary Tree,E,
4,problem,diameter-of-binary-tree,Diameter of Binary Tree,E,
4,problem,same-tree,Same Tree,E,
4,problem,lowest-common-ancestor-of-a-binary-search-tree,Lowest Common Ancestor of a BST,M,
4,problem,binary-tree-level-order-traversal,Binary Tree Level Order Traversal,M,
4,problem,validate-binary-search-tree,Validate Binary Search Tree,M,
4,problem,kth-smallest-element-in-a-bst,Kth Smallest Element in a BST,M,
4,problem,kth-largest-element-in-a-stream,Kth Largest Element in a Stream,E,
4,problem,last-stone-weight,Last Stone Weight,E,
4,problem,k-closest-points-to-origin,K Closest Points to Origin,M,
4,design,sd8,"Timed, 45 minutes: URL shortener, then compare with a written breakdown",,
4,design,sd9,"Timed, 45 minutes: rate limiter",,
5,problem,number-of-islands,Number of Islands,M,
5,problem,clone-graph,Clone Graph,M,
5,problem,max-area-of-island,Max Area of Island,M,
5,problem,rotting-oranges,Rotting Oranges,M,
5,problem,course-schedule,Course Schedule,M,
5,problem,pacific-atlantic-water-flow,Pacific Atlantic Water Flow,M,
5,problem,subsets,Subsets,M,
5,problem,combination-sum,Combination Sum,M,
5,problem,permutations,Permutations,M,
5,problem,word-search,Word Search,M,
5,design,sd10,"Timed, 45 minutes: news feed",,
5,design,sd11,"Timed, 45 minutes: ticket booking (like Ticketmaster)",,
6,problem,merge-intervals,Merge Intervals,M,
6,problem,insert-interval,Insert Interval,M,
6,problem,non-overlapping-intervals,Non-overlapping Intervals,M,
6,problem,maximum-subarray,Maximum Subarray,M,
6,problem,jump-game,Jump Game,M,
6,problem,climbing-stairs,Climbing Stairs,E,
6,problem,house-robber,House Robber,M,
6,problem,coin-change,Coin Change,M,
6,design,sd12,"Timed, 45 minutes: chat app (like WhatsApp)",,
6,design,sd13,"Full mock: one coding and one design round, timed, out loud",,
6,design,sd14,"Book a real mock or a diagnostic for the week of Jan 25",,
```

The problem order follows the [NeetCode roadmap](https://neetcode.io/roadmap); design reading is the free [System Design in a Hurry](https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction) guide.

## Handing off to Claude Code

Create an empty repo, add the three files below, then paste the kickoff prompt into Claude Code. Claude Code cannot open this doc or your artifacts, so everything it needs has to be in the repo.

| File | Contents |
| --- | --- |
| PLAN.md | This doc, exported as Markdown |
| CLAUDE.md | The conventions block below |
| seed/plan.csv | The CSV from the Seed data section |
| reference/phase1-tracker.html (optional) | The current tracker's HTML, from the Tracker source tab of the Interview prep handoff doc, as the visual reference for the port |

**CLAUDE.md:**

```markdown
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
```

**Kickoff prompt for the first session:**

```text
Read PLAN.md and CLAUDE.md. Build milestone M0 only. It has to be live on my domain by Sunday Dec 13 with about 6 to 8 hours of my time, so cut anything not needed to log a day and tick off problems.

1. In plan mode, propose the folder structure, the Drizzle schema for the M0 tables, and the list of domain functions. Wait for my OK.
2. Write the domain functions test-first: day status, streak, stats, redo due date. Cover weekends, the four holidays, an unlogged today and a missed weekday.
3. Seed from seed/plan.csv, then build the UI to match reference/phase1-tracker.html.
4. Add the /import route for the old tracker's JSON.
5. Walk me through deploying to Vercel with my subdomain.
```

For later milestones, start each session with: "Read PLAN.md. We are on M1 (or M2, M3). I have 60 minutes. Pick the next unchecked item and finish it."

## Open decisions

The first three affect M0, so settle them before the first Claude Code session. The rest can wait until their milestone.

- [ ] **Domain and existing site:** which domain, and is the current personal site static? The default puts the tracker on its own subdomain so it cannot break the main site.
- [ ] **Stack:** Next.js, confirmed Dec 10.
- [ ] **Interview language:** Python is assumed for coding practice and has not been confirmed.
- [ ] **Public page and partner:** switched on at launch or not, and who the accountability partner is, if anyone (M1).
- [ ] **Gate A timing:** start applying to no-LeetCode companies in week 4, or wait until Phase 1 ends (M2).
- [ ] **Search preferences:** location, remote only or not, contract vs full-time priority, target pay (M3).
- [ ] **Formation Diagnostic:** $199 only through Dec 31, then $299. Buy now only if it can be scheduled for the week of Jan 25.
