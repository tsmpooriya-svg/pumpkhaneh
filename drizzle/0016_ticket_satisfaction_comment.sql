ALTER TABLE "support_tickets"
  ADD COLUMN IF NOT EXISTS "satisfaction_comment" text;
