/**
 * =============================================================================
 *  آماده‌سازی پایگاه داده روی Netlify — پیش از build
 * =============================================================================
 *  Netlify Database (بستهٔ @netlify/database) خودش پایگاه داده را می‌سازد و
 *  نشانی‌اش را در NETLIFY_DB_URL می‌گذارد؛ نیازی به ساختن حساب جداگانه در
 *  سرویس دیگری نیست.
 *
 *  ولی مایگریشن‌های خودکار Netlify «درست پیش از انتشار» اجرا می‌شوند، یعنی
 *  بعد از build. صفحهٔ اصلی و صفحه‌های ISR هنگام build ساخته می‌شوند و همان‌جا
 *  از پایگاه داده می‌خوانند؛ پس در اولین deploy پایگاه دادهٔ خالی build را
 *  می‌شکست. این اسکریپت جلوتر از `next build` اجرا می‌شود و فایل‌های
 *  netlify-db/*.sql را به ترتیب، هر کدام فقط یک بار، اعمال می‌کند.
 *
 *  کی کاری نمی‌کند:
 *    • NETLIFY_DB_URL تعریف نشده (توسعهٔ محلی، یا سرور دیگر)
 *    • DATABASE_URL تعریف شده — یعنی کسی پایگاه دادهٔ خودش را عمداً وصل کرده
 *
 *  هر فایل داخل یک تراکنش اعمال می‌شود و نامش در جدول public._pk_setup ثبت
 *  می‌شود؛ deploy بعدی فقط فایل‌های تازه را اجرا می‌کند و داده‌ها (سفارش‌ها،
 *  تغییرات پنل) دست نمی‌خورند.
 * =============================================================================
 */
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import pg from "pg";

const url = process.env.NETLIFY_DB_URL || process.env.NETLIFY_DATABASE_URL;

if (!url || process.env.DATABASE_URL) {
  console.log("[netlify-db] skipped (no Netlify Database, or DATABASE_URL is set)");
  process.exit(0);
}

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "netlify-db");
const files = (await readdir(dir)).filter((f) => /^\d+_[\w-]+\.sql$/.test(f)).sort();

const client = new pg.Client({
  connectionString: url,
  // نشانی Netlify معمولاً خودش sslmode دارد؛ اگر نداشت، اتصال را رمزگذاری‌شده باز می‌کنیم
  ssl: /sslmode=/.test(url) ? undefined : { rejectUnauthorized: false },
});
await client.connect();

try {
  await client.query(
    "CREATE TABLE IF NOT EXISTS public._pk_setup (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())",
  );
  // فایل‌های pg_dump مسیر جست‌وجو را برای کل نشست خالی می‌کنند
  // (set_config('search_path', '', false)). روی پایگاه دادهٔ تازه همهٔ فایل‌ها در
  // یک نشست اجرا می‌شوند، پس فایل بعدی که نام جدول را بدون «public.» می‌نویسد
  // (مثلاً 0020) جدول را پیدا نمی‌کرد. بعد از هر فایل مقدار اولیه برگردانده می‌شود.
  const { search_path: initialSearchPath } = (await client.query("SHOW search_path")).rows[0];

  const done = new Set((await client.query("SELECT name FROM public._pk_setup")).rows.map((r) => r.name));

  for (const file of files) {
    if (done.has(file)) continue;
    const sql = await readFile(path.join(dir, file), "utf8");
    const started = Date.now();
    await client.query("BEGIN");
    try {
      await client.query(sql);
      await client.query("INSERT INTO public._pk_setup (name) VALUES ($1)", [file]);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw new Error(`[netlify-db] ${file} failed: ${error.message}`);
    }
    await client.query("SELECT pg_catalog.set_config('search_path', $1, false)", [initialSearchPath]);
    console.log(`[netlify-db] applied ${file} in ${Date.now() - started}ms`);
  }
  console.log(`[netlify-db] ready (${files.length} file(s), ${files.length - done.size} new)`);
} finally {
  await client.end();
}
