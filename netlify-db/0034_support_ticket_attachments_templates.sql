CREATE TABLE IF NOT EXISTS public.support_ticket_uploads (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ticket_id" uuid,
	"customer_id" uuid,
	"user_id" uuid,
	"storage_key" text NOT NULL,
	"filename" varchar(220) NOT NULL,
	"mime_type" varchar(80) NOT NULL,
	"size_bytes" integer NOT NULL,
	"width" integer,
	"height" integer,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "support_ticket_uploads_ticket_id_fk" FOREIGN KEY ("ticket_id") REFERENCES public.support_tickets("id") ON DELETE cascade,
	CONSTRAINT "support_ticket_uploads_customer_id_fk" FOREIGN KEY ("customer_id") REFERENCES public.customers("id") ON DELETE cascade,
	CONSTRAINT "support_ticket_uploads_user_id_fk" FOREIGN KEY ("user_id") REFERENCES public.users("id") ON DELETE cascade
);

CREATE TABLE IF NOT EXISTS public.support_ticket_attachments (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"message_id" uuid NOT NULL,
	"storage_key" text NOT NULL,
	"filename" varchar(220) NOT NULL,
	"mime_type" varchar(80) NOT NULL,
	"size_bytes" integer NOT NULL,
	"width" integer,
	"height" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "support_ticket_attachments_message_id_fk" FOREIGN KEY ("message_id") REFERENCES public.support_ticket_messages("id") ON DELETE cascade
);

CREATE TABLE IF NOT EXISTS public.support_reply_templates (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar(140) NOT NULL,
	"body" text NOT NULL,
	"category" "ticket_category",
	"position" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "support_reply_templates_created_by_fk" FOREIGN KEY ("created_by") REFERENCES public.users("id") ON DELETE set null
);

CREATE INDEX IF NOT EXISTS "support_ticket_uploads_customer_idx" ON public.support_ticket_uploads USING btree ("customer_id","created_at");
CREATE INDEX IF NOT EXISTS "support_ticket_uploads_user_idx" ON public.support_ticket_uploads USING btree ("user_id","created_at");
CREATE INDEX IF NOT EXISTS "support_ticket_uploads_expires_idx" ON public.support_ticket_uploads USING btree ("expires_at");
CREATE INDEX IF NOT EXISTS "support_ticket_attachments_message_idx" ON public.support_ticket_attachments USING btree ("message_id");
CREATE INDEX IF NOT EXISTS "support_reply_templates_active_idx" ON public.support_reply_templates USING btree ("is_active","position","updated_at");
