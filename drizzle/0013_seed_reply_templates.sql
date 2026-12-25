INSERT INTO "support_reply_templates" ("title", "body", "position", "is_active")
SELECT 'دریافت پیام و پیگیری', 'سلام {{customerName}} عزیز، پیام شما را دریافت کردیم و در حال بررسی آن هستیم. به‌زودی نتیجه را اعلام می‌کنیم.', 10, true
WHERE NOT EXISTS (SELECT 1 FROM "support_reply_templates" WHERE "title" = 'دریافت پیام و پیگیری');
--> statement-breakpoint
INSERT INTO "support_reply_templates" ("title", "body", "position", "is_active")
SELECT 'درخواست عکس و مشخصات', 'سلام {{customerName}} عزیز، لطفاً یک عکس واضح از پلاک یا قطعه و مدل دستگاه را بفرستید تا دقیق‌تر راهنمایی‌تان کنیم.', 20, true
WHERE NOT EXISTS (SELECT 1 FROM "support_reply_templates" WHERE "title" = 'درخواست عکس و مشخصات');
--> statement-breakpoint
INSERT INTO "support_reply_templates" ("title", "body", "position", "is_active")
SELECT 'بررسی موجودی و قیمت', 'سلام {{customerName}} عزیز، موجودی و قیمت را بررسی می‌کنیم و نتیجه را همین‌جا برایتان می‌فرستیم.', 30, true
WHERE NOT EXISTS (SELECT 1 FROM "support_reply_templates" WHERE "title" = 'بررسی موجودی و قیمت');
--> statement-breakpoint
INSERT INTO "support_reply_templates" ("title", "body", "position", "is_active")
SELECT 'اطلاعات سفارش', 'سلام {{customerName}} عزیز، برای پیگیری سفارش لطفاً شماره سفارش یا شماره تماس ثبت‌شده را ارسال کنید.', 40, true
WHERE NOT EXISTS (SELECT 1 FROM "support_reply_templates" WHERE "title" = 'اطلاعات سفارش');
--> statement-breakpoint
INSERT INTO "support_reply_templates" ("title", "body", "position", "is_active")
SELECT 'پایان پیگیری', 'خوشحالیم که کمکتان کردیم {{customerName}} عزیز. اگر سؤال دیگری داشتید، همین تیکت را ادامه دهید.', 50, true
WHERE NOT EXISTS (SELECT 1 FROM "support_reply_templates" WHERE "title" = 'پایان پیگیری');
