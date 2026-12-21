ALTER TABLE "room" ADD COLUMN "host_code" text;--> statement-breakpoint
ALTER TABLE "workspace" ADD COLUMN "kind" text DEFAULT 'company' NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "room_host_code_idx" ON "room" USING btree ("host_code");