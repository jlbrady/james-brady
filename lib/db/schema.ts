import { sql } from "drizzle-orm";
import { check, index, integer, jsonb, pgEnum, pgTable, smallint, text, timestamp } from "drizzle-orm/pg-core";

/** Days are YYYY-MM-DD strings in America/New_York, never timestamps. */
const isDay = (col: unknown) => sql`${col} ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'`;

export const itemKind = pgEnum("item_kind", ["problem", "design"]);
export const dayKind = pgEnum("day_kind", ["full", "min"]);
export const outcome = pgEnum("outcome", ["solved", "needed_help", "resolved"]);

export const planItems = pgTable(
  "plan_items",
  {
    id: text("id").primaryKey(),
    kind: itemKind("kind").notNull(),
    week: smallint("week").notNull(),
    position: smallint("position").notNull(),
    title: text("title").notNull(),
    difficulty: text("difficulty").$type<"E" | "M">(),
    url: text("url"),
  },
  (t) => [
    check("plan_items_week", sql`${t.week} between 1 and 6`),
    check("plan_items_difficulty", sql`${t.difficulty} in ('E', 'M')`),
  ],
);

export const dayLogs = pgTable(
  "day_logs",
  {
    date: text("date").primaryKey(),
    kind: dayKind("kind").notNull(),
    minutes: integer("minutes"),
    note: text("note"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [check("day_logs_date", isDay(t.date))],
);

export const attempts = pgTable(
  "attempts",
  {
    /** Also the attempt order: the highest id per item is its status. */
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    planItemId: text("plan_item_id")
      .notNull()
      .references(() => planItems.id),
    date: text("date").notNull(),
    outcome: outcome("outcome").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("attempts_item_idx").on(t.planItemId, t.id), check("attempts_date", isDay(t.date))],
);

export const designDone = pgTable(
  "design_done",
  {
    planItemId: text("plan_item_id")
      .primaryKey()
      .references(() => planItems.id),
    doneOn: text("done_on").notNull(),
  },
  (t) => [check("design_done_date", isDay(t.doneOn))],
);

export const checkins = pgTable(
  "checkins",
  {
    week: smallint("week").primaryKey(),
    text: text("text").notNull().default(""),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [check("checkins_week", sql`${t.week} between 1 and 6`)],
);

/** One row (id = 1). M1 adds reminder, public page and partner columns. */
export const settings = pgTable(
  "settings",
  {
    id: smallint("id").primaryKey().default(1),
    startDate: text("start_date").notNull(),
    endDate: text("end_date").notNull(),
    holidays: jsonb("holidays").$type<Record<string, string>>().notNull().default({}),
    timezone: text("timezone").notNull().default("America/New_York"),
  },
  (t) => [check("settings_single_row", sql`${t.id} = 1`)],
);
