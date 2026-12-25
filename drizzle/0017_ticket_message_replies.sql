ALTER TABLE "support_ticket_messages"
  ADD COLUMN IF NOT EXISTS "reply_to_message_id" uuid
  REFERENCES "support_ticket_messages"("id") ON DELETE SET NULL;
