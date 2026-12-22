ALTER TABLE "user" ADD COLUMN "blocked" boolean DEFAULT false NOT NULL;--> statement-breakpoint
UPDATE "room" SET "name" = 'Kişisel salonum' WHERE "name" = 'Kişisel odam';
