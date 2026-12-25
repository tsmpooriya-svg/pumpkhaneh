ALTER TABLE public.support_ticket_presence
  ADD COLUMN IF NOT EXISTS is_typing boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS public.support_ticket_customer_presence (
  ticket_id uuid NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  is_typing boolean NOT NULL DEFAULT false
);

CREATE UNIQUE INDEX IF NOT EXISTS support_ticket_customer_presence_ticket_customer_key
  ON public.support_ticket_customer_presence (ticket_id, customer_id);

CREATE INDEX IF NOT EXISTS support_ticket_customer_presence_seen_idx
  ON public.support_ticket_customer_presence (ticket_id, last_seen_at);
