CREATE TYPE "public"."mock_kind" AS ENUM('coding', 'design', 'behavioral');--> statement-breakpoint
CREATE TYPE "public"."mock_source" AS ENUM('self', 'peer', 'interviewing.io', 'formation', 'other');--> statement-breakpoint
CREATE TABLE "mocks" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "mocks_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"date" text NOT NULL,
	"kind" "mock_kind" NOT NULL,
	"source" "mock_source" DEFAULT 'self' NOT NULL,
	"duration_min" smallint,
	"scores" jsonb NOT NULL,
	"overall" real NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "mocks_date" CHECK ("mocks"."date" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
	CONSTRAINT "mocks_overall" CHECK ("mocks"."overall" between 1 and 4)
);
--> statement-breakpoint
CREATE TABLE "stories" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "stories_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"title" text NOT NULL,
	"tags" text DEFAULT '' NOT NULL,
	"situation" text DEFAULT '' NOT NULL,
	"task" text DEFAULT '' NOT NULL,
	"action" text DEFAULT '' NOT NULL,
	"result" text DEFAULT '' NOT NULL,
	"ready" boolean DEFAULT false NOT NULL,
	"time_away" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "gate_thresholds" jsonb DEFAULT '{"aDays":12,"aStories":5,"bProblems":45,"bDesignRounds":2,"bDesignAverage":3}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "resume_updated" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "phase2_started" boolean DEFAULT false NOT NULL;