ALTER TABLE public.support_ticket_messages
  ADD COLUMN IF NOT EXISTS reply_to_message_id uuid
  REFERENCES public.support_ticket_messages(id) ON DELETE SET NULL;
