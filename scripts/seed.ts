/**
 * Seed the plan from seed/plan.csv and the Phase 1 settings. Safe to run again:
 * it upserts plan items and settings and never touches logs or attempts.
 * Companies and Phase 2 tasks come from private/seed.json, which is git-ignored so the
 * public repo never names them. On Vercel the file is absent and that step is skipped;
 * the rows already in the database stay. When present, they are only added when missing,
 * so edits made on the site are kept.
 * Reads DATABASE_URL from the environment.
 */
import { existsSync, readFileSync } from "node:fs";
import { sql } from "drizzle-orm";
import { createDb } from "../lib/db/client.ts";
import { companies, phase2Tasks, planItems, settings } from "../lib/db/schema.ts";
import { parsePlanCsv } from "../lib/domain/csv.ts";
import { PHASE1 } from "../lib/domain/phase1.ts";
import { parsePrivateSeed } from "../lib/domain/pipeline.ts";

const items = parsePlanCsv(readFileSync(new URL("../seed/plan.csv", import.meta.url), "utf8"));
const privateSeedUrl = new URL("../private/seed.json", import.meta.url);
const privateSeed = existsSync(privateSeedUrl)
  ? parsePrivateSeed(JSON.parse(readFileSync(privateSeedUrl, "utf8")))
  : { companies: [], phase2Tasks: [] };
const { db, client } = createDb();

try {
  await db
    .insert(planItems)
    .values(items)
    .onConflictDoUpdate({
      target: planItems.id,
      set: {
        kind: sql`excluded.kind`,
        week: sql`excluded.week`,
        position: sql`excluded.position`,
        title: sql`excluded.title`,
        difficulty: sql`excluded.difficulty`,
        url: sql`excluded.url`,
      },
    });

  const row = { id: 1, startDate: PHASE1.start, endDate: PHASE1.end, holidays: { ...PHASE1.holidays } };
  await db.insert(settings).values(row).onConflictDoUpdate({ target: settings.id, set: row });

  if (privateSeed.companies.length) {
    await db.insert(companies).values(privateSeed.companies).onConflictDoNothing({ target: companies.name });
  }
  if (privateSeed.phase2Tasks.length) {
    await db.insert(phase2Tasks).values(privateSeed.phase2Tasks).onConflictDoNothing({ target: phase2Tasks.id });
  }

  const [counts] = await db.execute<{ problems: number; design: number; settings: number; companies: number; tasks: number }>(sql`
    select
      (select count(*)::int from plan_items where kind = 'problem') as problems,
      (select count(*)::int from plan_items where kind = 'design') as design,
      (select count(*)::int from settings) as settings,
      (select count(*)::int from companies) as companies,
      (select count(*)::int from phase2_tasks) as tasks`);
  console.log(
    `Seeded: ${counts.problems} problems, ${counts.design} design topics, ${counts.settings} settings row, ` +
      `${counts.companies} companies, ${counts.tasks} Phase 2 tasks.`,
  );
} finally {
  await client.end();
}
