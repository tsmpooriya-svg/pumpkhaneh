/**
 * =============================================================================
 *  عکس محصولات روی پیش‌نمایش Netlify — پیش از build
 * =============================================================================
 *  سایت اصلی عکس‌ها را با `photos:apply:repo` روی دیسک سرور (MEDIA_STORAGE_ROOT)
 *  می‌نویسد. Netlify دیسک ماندگار ندارد، پس این اسکریپت در هر build همان
 *  عکس‌های product-photos/ را پردازش می‌کند، در public/images/products/repo/
 *  می‌گذارد و نشانی ایستای آن‌ها را در Netlify Database ثبت می‌کند — پیش از
 *  `next build`، چون صفحه‌های محصول همان‌جا از پایگاه داده ساخته می‌شوند.
 *
 *  کی کاری نمی‌کند: همان شرط netlify-db-setup.mjs — یعنی وقتی NETLIFY_DB_URL
 *  نیست (سرور اصلی، توسعهٔ محلی) یا DATABASE_URL عمداً تنظیم شده است.
 * =============================================================================
 */
import { spawnSync } from "node:child_process";

const netlifyUrl = process.env.NETLIFY_DB_URL || process.env.NETLIFY_DATABASE_URL;

if (!netlifyUrl || process.env.DATABASE_URL) {
  console.log("[netlify-photos] skipped (no Netlify Database, or DATABASE_URL is set)");
  process.exit(0);
}

// مثل netlify-db-setup: اگر نشانی خودش sslmode نداشت، اتصال رمزگذاری‌شده باز شود
const databaseUrl = /sslmode=/.test(netlifyUrl)
  ? netlifyUrl
  : `${netlifyUrl}${netlifyUrl.includes("?") ? "&" : "?"}sslmode=no-verify`;

const env = {
  ...process.env,
  DATABASE_URL: databaseUrl,
  PHOTOS_DIR: "product-photos",
  PHOTOS_STATIC_DIR: "public/images/products/repo",
};

for (const args of [["scripts/photo-plan.ts"], ["scripts/apply-family-photos.ts", "--apply"]]) {
  const run = spawnSync("npx", ["tsx", ...args], { env, stdio: "inherit" });
  if (run.status !== 0) {
    console.error(`[netlify-photos] ${args[0]} failed`);
    process.exit(run.status ?? 1);
  }
}
