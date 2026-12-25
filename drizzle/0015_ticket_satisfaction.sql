ALTER TABLE "support_tickets"
  ADD COLUMN IF NOT EXISTS "satisfaction_rating" integer,
  ADD COLUMN IF NOT EXISTS "satisfaction_rated_at" timestamp with time zone;
