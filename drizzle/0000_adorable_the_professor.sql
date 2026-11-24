CREATE TABLE "audits" (
	"id" serial PRIMARY KEY NOT NULL,
	"site_id" text NOT NULL,
	"bin_id" text NOT NULL,
	"items" jsonb NOT NULL,
	"total_items" integer NOT NULL,
	"contaminants" integer NOT NULL,
	"total_kg" real NOT NULL,
	"contaminant_kg" real NOT NULL,
	"auditor" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bins" (
	"id" text PRIMARY KEY NOT NULL,
	"site_id" text NOT NULL,
	"slug" text NOT NULL,
	"label" text NOT NULL,
	"stream" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bins_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "interventions" (
	"id" serial PRIMARY KEY NOT NULL,
	"site_id" text NOT NULL,
	"bin_id" text,
	"kind" text NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"targets" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "scans" (
	"id" serial PRIMARY KEY NOT NULL,
	"site_id" text NOT NULL,
	"bin_id" text,
	"item_key" text NOT NULL,
	"stream" text NOT NULL,
	"bin_stream" text,
	"caught" boolean DEFAULT false NOT NULL,
	"confidence" real DEFAULT 0 NOT NULL,
	"corrected" boolean DEFAULT false NOT NULL,
	"model_top" text,
	"source" text DEFAULT 'camera' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sites" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"org" text DEFAULT '' NOT NULL,
	"pack" text DEFAULT 'us' NOT NULL,
	"admin_key" text NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL,
	"fee_per_ton" real DEFAULT 75 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sites_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "audits" ADD CONSTRAINT "audits_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."sites"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bins" ADD CONSTRAINT "bins_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."sites"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "interventions" ADD CONSTRAINT "interventions_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."sites"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scans" ADD CONSTRAINT "scans_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."sites"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "audits_site_idx" ON "audits" USING btree ("site_id","created_at");--> statement-breakpoint
CREATE INDEX "scans_site_idx" ON "scans" USING btree ("site_id","created_at");