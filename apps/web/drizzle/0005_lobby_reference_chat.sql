ALTER TABLE "lobby_request" ADD COLUMN "reference" text;--> statement-breakpoint
ALTER TABLE "lobby_request" ADD COLUMN "messages" jsonb DEFAULT '[]'::jsonb NOT NULL;