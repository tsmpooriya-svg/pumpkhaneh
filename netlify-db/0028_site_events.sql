-- =============================================================================
--  رویدادهای قیف فروش (افزودن به سبد استعلام، زدن روی تلفن/واتس‌اپ)
--  همتای drizzle/0010_site_events.sql؛ اجرای دوباره‌اش بی‌خطر است.
--  فقط جدول تازه می‌سازد؛ به هیچ دادهٔ موجودی دست نمی‌زند.
-- =============================================================================

CREATE TABLE IF NOT EXISTS "site_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(24) NOT NULL,
	"path" varchar(200) NOT NULL,
	"detail" varchar(200),
	"visitor" varchar(16) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "site_events_name_idx" ON "site_events" USING btree ("name","created_at");
