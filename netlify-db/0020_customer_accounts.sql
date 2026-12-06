-- =============================================================================
--  Customer accounts: login by SMS code / password / Google, sessions, addresses
--  Mirrors drizzle/0008_customer_accounts.sql, written to be safe to re-run.
-- =============================================================================

CREATE TABLE IF NOT EXISTS "public"."customer_addresses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"customer_id" uuid NOT NULL,
	"label" varchar(60) NOT NULL,
	"recipient_name" varchar(160) NOT NULL,
	"recipient_phone" varchar(24) NOT NULL,
	"province" varchar(80) NOT NULL,
	"city" varchar(80) NOT NULL,
	"address" text NOT NULL,
	"postal_code" varchar(16),
	"is_default" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "public"."customer_otps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"phone" varchar(24) NOT NULL,
	"code_hash" varchar(128) NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"consumed_at" timestamp with time zone,
	"ip" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "public"."customer_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"customer_id" uuid NOT NULL,
	"token_hash" varchar(128) NOT NULL,
	"user_agent" text,
	"ip" varchar(64),
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE "customers" ADD COLUMN IF NOT EXISTS "password_hash" text;

ALTER TABLE "customers" ADD COLUMN IF NOT EXISTS "phone_verified_at" timestamp with time zone;

ALTER TABLE "customers" ADD COLUMN IF NOT EXISTS "google_sub" varchar(64);

ALTER TABLE "customers" ADD COLUMN IF NOT EXISTS "google_email" varchar(190);

ALTER TABLE "customers" ADD COLUMN IF NOT EXISTS "last_login_at" timestamp with time zone;

ALTER TABLE "customers" ADD COLUMN IF NOT EXISTS "failed_login_count" integer DEFAULT 0 NOT NULL;

ALTER TABLE "customers" ADD COLUMN IF NOT EXISTS "locked_until" timestamp with time zone;

DO $$ BEGIN
  ALTER TABLE "customer_addresses" ADD CONSTRAINT "customer_addresses_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "customer_sessions" ADD CONSTRAINT "customer_sessions_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS "customer_addresses_customer_idx" ON "customer_addresses" USING btree ("customer_id");

CREATE INDEX IF NOT EXISTS "customer_otps_phone_idx" ON "customer_otps" USING btree ("phone","created_at");

CREATE UNIQUE INDEX IF NOT EXISTS "customer_sessions_token_key" ON "customer_sessions" USING btree ("token_hash");

CREATE INDEX IF NOT EXISTS "customer_sessions_customer_idx" ON "customer_sessions" USING btree ("customer_id");

CREATE INDEX IF NOT EXISTS "customer_sessions_expiry_idx" ON "customer_sessions" USING btree ("expires_at");

CREATE UNIQUE INDEX IF NOT EXISTS "customers_google_sub_key" ON "customers" USING btree ("google_sub");
