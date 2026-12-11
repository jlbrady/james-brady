CREATE TYPE "public"."reading_event_kind" AS ENUM('shown', 'click', 'dismiss');--> statement-breakpoint
CREATE TABLE "reading_articles" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "reading_articles_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"url" text NOT NULL,
	"source" text NOT NULL,
	"title" text NOT NULL,
	"summary" text DEFAULT '' NOT NULL,
	"published_at" timestamp with time zone NOT NULL,
	"points" integer,
	"comments_url" text,
	"fetched_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reading_articles_url_unique" UNIQUE("url")
);
--> statement-breakpoint
CREATE TABLE "reading_events" (
	"article_id" integer NOT NULL,
	"kind" "reading_event_kind" NOT NULL,
	"source" text NOT NULL,
	"tokens" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reading_events_article_id_kind_pk" PRIMARY KEY("article_id","kind")
);
--> statement-breakpoint
CREATE INDEX "reading_articles_published_idx" ON "reading_articles" USING btree ("published_at");