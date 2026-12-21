CREATE TABLE "recording" (
	"id" text PRIMARY KEY NOT NULL,
	"workspace_id" text NOT NULL,
	"room_id" text,
	"title" text NOT NULL,
	"egress_id" text NOT NULL,
	"status" text DEFAULT 'starting' NOT NULL,
	"started_by_name" text,
	"scheduled_id" text,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ended_at" timestamp with time zone,
	"duration_sec" integer,
	"size_bytes" bigint,
	"error" text
);
--> statement-breakpoint
CREATE TABLE "scheduled_meeting" (
	"id" text PRIMARY KEY NOT NULL,
	"workspace_id" text NOT NULL,
	"room_id" text NOT NULL,
	"title" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"auto_record" boolean DEFAULT true NOT NULL,
	"record_started_at" timestamp with time zone,
	"created_by" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "recording" ADD CONSTRAINT "recording_workspace_id_workspace_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspace"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recording" ADD CONSTRAINT "recording_room_id_room_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."room"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recording" ADD CONSTRAINT "recording_scheduled_id_scheduled_meeting_id_fk" FOREIGN KEY ("scheduled_id") REFERENCES "public"."scheduled_meeting"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scheduled_meeting" ADD CONSTRAINT "scheduled_meeting_workspace_id_workspace_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspace"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scheduled_meeting" ADD CONSTRAINT "scheduled_meeting_room_id_room_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."room"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scheduled_meeting" ADD CONSTRAINT "scheduled_meeting_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "recording_egress_idx" ON "recording" USING btree ("egress_id");--> statement-breakpoint
CREATE INDEX "recording_ws_idx" ON "recording" USING btree ("workspace_id");--> statement-breakpoint
CREATE INDEX "sched_ws_idx" ON "scheduled_meeting" USING btree ("workspace_id");--> statement-breakpoint
CREATE INDEX "sched_starts_idx" ON "scheduled_meeting" USING btree ("starts_at");