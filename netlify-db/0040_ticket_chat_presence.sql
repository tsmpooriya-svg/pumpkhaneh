CREATE TABLE IF NOT EXISTS public.support_ticket_presence (
  ticket_id uuid NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  last_seen_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS support_ticket_presence_ticket_user_key
  ON public.support_ticket_presence (ticket_id, user_id);

CREATE INDEX IF NOT EXISTS support_ticket_presence_seen_idx
  ON public.support_ticket_presence (ticket_id, last_seen_at);
