CREATE TYPE "public"."day_kind" AS ENUM('full', 'min');--> statement-breakpoint
CREATE TYPE "public"."item_kind" AS ENUM('problem', 'design');--> statement-breakpoint
CREATE TYPE "public"."outcome" AS ENUM('solved', 'needed_help', 'resolved');--> statement-breakpoint
CREATE TABLE "attempts" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "attempts_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"plan_item_id" text NOT NULL,
	"date" text NOT NULL,
	"outcome" "outcome" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "attempts_date" CHECK ("attempts"."date" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$')
);
--> statement-breakpoint
CREATE TABLE "checkins" (
	"week" smallint PRIMARY KEY NOT NULL,
	"text" text DEFAULT '' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "checkins_week" CHECK ("checkins"."week" between 1 and 6)
);
--> statement-breakpoint
CREATE TABLE "day_logs" (
	"date" text PRIMARY KEY NOT NULL,
	"kind" "day_kind" NOT NULL,
	"minutes" integer,
	"note" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "day_logs_date" CHECK ("day_logs"."date" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$')
);
--> statement-breakpoint
CREATE TABLE "design_done" (
	"plan_item_id" text PRIMARY KEY NOT NULL,
	"done_on" text NOT NULL,
	CONSTRAINT "design_done_date" CHECK ("design_done"."done_on" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$')
);
--> statement-breakpoint
CREATE TABLE "plan_items" (
	"id" text PRIMARY KEY NOT NULL,
	"kind" "item_kind" NOT NULL,
	"week" smallint NOT NULL,
	"position" smallint NOT NULL,
	"title" text NOT NULL,
	"difficulty" text,
	"url" text,
	CONSTRAINT "plan_items_week" CHECK ("plan_items"."week" between 1 and 6),
	CONSTRAINT "plan_items_difficulty" CHECK ("plan_items"."difficulty" in ('E', 'M'))
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"id" smallint PRIMARY KEY DEFAULT 1 NOT NULL,
	"start_date" text NOT NULL,
	"end_date" text NOT NULL,
	"holidays" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"timezone" text DEFAULT 'America/New_York' NOT NULL,
	CONSTRAINT "settings_single_row" CHECK ("settings"."id" = 1)
);
--> statement-breakpoint
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_plan_item_id_plan_items_id_fk" FOREIGN KEY ("plan_item_id") REFERENCES "public"."plan_items"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_done" ADD CONSTRAINT "design_done_plan_item_id_plan_items_id_fk" FOREIGN KEY ("plan_item_id") REFERENCES "public"."plan_items"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "attempts_item_idx" ON "attempts" USING btree ("plan_item_id","id");