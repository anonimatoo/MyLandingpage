CREATE TABLE "analytics_events" (
	"id" uuid PRIMARY KEY NOT NULL,
	"session" uuid NOT NULL,
	"visitor" uuid NOT NULL,
	"type" text NOT NULL,
	"element" text NOT NULL,
	"page" text NOT NULL,
	"source" text NOT NULL,
	"device" text NOT NULL,
	"utm" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor" text NOT NULL,
	"action" text NOT NULL,
	"scope" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "leads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"company" text DEFAULT '' NOT NULL,
	"phone" text NOT NULL,
	"email" text DEFAULT '' NOT NULL,
	"interest" text DEFAULT '' NOT NULL,
	"source" text NOT NULL,
	"status" text DEFAULT 'Novo contato' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lead_notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"lead" uuid NOT NULL,
	"note" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "page_scans" (
	"id" text PRIMARY KEY NOT NULL,
	"result" jsonb NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "quote_requests" (
	"id" uuid PRIMARY KEY NOT NULL,
	"message" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rate_buckets" (
	"id" text PRIMARY KEY NOT NULL,
	"count" integer NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "site_content" (
	"id" integer PRIMARY KEY NOT NULL,
	"draft" jsonb NOT NULL,
	"published" jsonb,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "single_site" CHECK ("site_content"."id"=1)
);
--> statement-breakpoint
ALTER TABLE "lead_notes" ADD CONSTRAINT "lead_notes_lead_leads_id_fk" FOREIGN KEY ("lead") REFERENCES "public"."leads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quote_requests" ADD CONSTRAINT "quote_requests_id_leads_id_fk" FOREIGN KEY ("id") REFERENCES "public"."leads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "analytics_date" ON "analytics_events" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "analytics_type_date" ON "analytics_events" USING btree ("type","created_at");--> statement-breakpoint
CREATE INDEX "analytics_session" ON "analytics_events" USING btree ("session");--> statement-breakpoint
CREATE INDEX "audit_date" ON "audit_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "leads_status_date" ON "leads" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "notes_lead_date" ON "lead_notes" USING btree ("lead","created_at");--> statement-breakpoint
CREATE INDEX "scans_expiry" ON "page_scans" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "quotes_date" ON "quote_requests" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "rate_expiry" ON "rate_buckets" USING btree ("expires_at");