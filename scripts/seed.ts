/**
 * Seed the plan from seed/plan.csv and the Phase 1 settings. Safe to run again:
 * it upserts plan items and settings and never touches logs or attempts.
 * Reads DATABASE_URL from the environment.
 */
import { readFileSync } from "node:fs";
import { sql } from "drizzle-orm";
import { createDb } from "../lib/db/client.ts";
import { planItems, settings } from "../lib/db/schema.ts";
import { parsePlanCsv } from "../lib/domain/csv.ts";
import { PHASE1 } from "../lib/domain/phase1.ts";

const items = parsePlanCsv(readFileSync(new URL("../seed/plan.csv", import.meta.url), "utf8"));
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

  const [counts] = await db.execute<{ problems: number; design: number; settings: number }>(sql`
    select
      (select count(*)::int from plan_items where kind = 'problem') as problems,
      (select count(*)::int from plan_items where kind = 'design') as design,
      (select count(*)::int from settings) as settings`);
  console.log(`Seeded: ${counts.problems} problems, ${counts.design} design topics, ${counts.settings} settings row.`);
} finally {
  await client.end();
}
