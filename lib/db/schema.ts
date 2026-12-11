import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/** Days are YYYY-MM-DD strings in America/New_York, never timestamps. */
const isDay = (col: unknown) => sql`${col} ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'`;

export const itemKind = pgEnum("item_kind", ["problem", "design"]);
export const dayKind = pgEnum("day_kind", ["full", "min"]);
export const outcome = pgEnum("outcome", ["solved", "needed_help", "resolved"]);
export const emailKind = pgEnum("email_kind", ["evening", "morning_after", "checkin", "partner"]);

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
    minutes: smallint("minutes"),
    outLoud: boolean("out_loud"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("attempts_item_idx").on(t.planItemId, t.id),
    check("attempts_date", isDay(t.date)),
    check("attempts_minutes", sql`${t.minutes} between 1 and 600`),
  ],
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
    /** M0's single free-text field. Copied into went_well by migration 0001; no longer written. */
    text: text("text").notNull().default(""),
    wentWell: text("went_well").notNull().default(""),
    stuck: text("stuck").notNull().default(""),
    nextWeek: text("next_week").notNull().default(""),
    confCoding: smallint("conf_coding"),
    confDesign: smallint("conf_design"),
    confBehavioral: smallint("conf_behavioral"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("checkins_week", sql`${t.week} between 1 and 6`),
    check(
      "checkins_conf",
      sql`coalesce(${t.confCoding}, 1) between 1 and 5 and coalesce(${t.confDesign}, 1) between 1 and 5 and coalesce(${t.confBehavioral}, 1) between 1 and 5`,
    ),
  ],
);

/** One row (id = 1). Times are "HH:MM" in America/New_York. */
export const settings = pgTable(
  "settings",
  {
    id: smallint("id").primaryKey().default(1),
    startDate: text("start_date").notNull(),
    endDate: text("end_date").notNull(),
    holidays: jsonb("holidays").$type<Record<string, string>>().notNull().default({}),
    timezone: text("timezone").notNull().default("America/New_York"),
    displayName: text("display_name"),
    reminderEmail: text("reminder_email"),
    remindersEnabled: boolean("reminders_enabled").notNull().default(true),
    eveningTime: text("evening_time").notNull().default("19:30"),
    morningTime: text("morning_time").notNull().default("08:00"),
    checkinTime: text("checkin_time").notNull().default("18:00"),
    publicEnabled: boolean("public_enabled").notNull().default(false),
    publicSlug: text("public_slug"),
    partnerEnabled: boolean("partner_enabled").notNull().default(false),
    partnerEmail: text("partner_email"),
    partnerTime: text("partner_time").notNull().default("20:00"),
  },
  (t) => [check("settings_single_row", sql`${t.id} = 1`), uniqueIndex("settings_public_slug").on(t.publicSlug)],
);

/** One row per email sent: makes each reminder at-most-once per day, even if a cron tick repeats. */
export const emailLog = pgTable(
  "email_log",
  {
    kind: emailKind("kind").notNull(),
    day: text("day").notNull(),
    sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.kind, t.day] }), check("email_log_day", isDay(t.day))],
);

/** Nonces for one-tap email links. A link works once: used_at is set on first use. */
export const magicLinks = pgTable("magic_links", {
  nonce: text("nonce").primaryKey(),
  day: text("day").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
});
