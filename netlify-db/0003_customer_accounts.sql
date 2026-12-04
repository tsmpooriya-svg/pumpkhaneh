-- حساب کاربری مشتری: کد یک‌بار مصرف و نشست — همان drizzle/0008_customer_accounts.sql
-- با IF NOT EXISTS تا اگر پایگاه داده از قبل این‌ها را داشت، deploy نشکند.

CREATE TABLE IF NOT EXISTS "customer_otps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"phone" varchar(24) NOT NULL,
	"code_hash" varchar(128) NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"consumed_at" timestamp with time zone,
	"ip" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "customer_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"customer_id" uuid NOT NULL REFERENCES "public"."customers"("id") ON DELETE cascade,
	"token_hash" varchar(128) NOT NULL,
	"user_agent" text,
	"ip" varchar(64),
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE "customers" ADD COLUMN IF NOT EXISTS "last_login_at" timestamp with time zone;

CREATE INDEX IF NOT EXISTS "customer_otps_phone_idx" ON "customer_otps" USING btree ("phone","created_at");
CREATE UNIQUE INDEX IF NOT EXISTS "customer_sessions_token_key" ON "customer_sessions" USING btree ("token_hash");
CREATE INDEX IF NOT EXISTS "customer_sessions_customer_idx" ON "customer_sessions" USING btree ("customer_id");
CREATE INDEX IF NOT EXISTS "customer_sessions_expiry_idx" ON "customer_sessions" USING btree ("expires_at");
