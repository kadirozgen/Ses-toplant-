-- Mevcut odalara rastgele moderatör anahtarı verilir, sonra varsayılan kaldırılır
ALTER TABLE "room" ADD COLUMN "host_key" text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL;--> statement-breakpoint
ALTER TABLE "room" ALTER COLUMN "host_key" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "workspace" ADD COLUMN "kind" text DEFAULT 'company' NOT NULL;
