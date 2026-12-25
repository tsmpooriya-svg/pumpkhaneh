import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isProd ? "" : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "media-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "frame-src 'none'",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  ...(isProd ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(self), geolocation=(), browsing-topics=(), interest-cohort=()",
  },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  ...(isProd
    ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]
    : []),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  /*
   * روی Netlify اگر NEXT_PUBLIC_SITE_URL تنظیم نشده باشد، نشانی اصلی سایت که
   * خود Netlify هنگام build در URL می‌گذارد استفاده می‌شود. جای دیگر (بدون هر
   * دو) همان بررسی src/config/site.ts جلوی build با نشانی localhost را می‌گیرد.
   */
  env: {
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || process.env.URL || "",
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      /*
       * فایل‌های پوشهٔ public به‌طور پیش‌فرض «max-age=0» می‌گیرند؛ یعنی در هر بازدید
       * دوباره، مرورگر برای هر فونت و آیکن یک رفت‌وبرگشت جدا می‌زند تا 304 بگیرد
       * (روی اینترنت موبایل با تأخیر بالا، هر کدام چند صد میلی‌ثانیه). نام این
       * فایل‌ها هش ندارد، پس immutable نمی‌گذاریم: مدتی تازه می‌مانند و بعد در
       * پس‌زمینه دوباره بررسی می‌شوند (stale-while-revalidate) تا اگر فایلی با همان
       * نام عوض شد، بازدیدکننده نسخهٔ تازه را هم بگیرد.
       */
      {
        source: "/fonts/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=31536000" }],
      },
      ...["/images/:path*", "/brand/:path*", "/models/:path*", "/favicon.ico"].map((source) => ({
        source,
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }],
      })),
      {
        source: "/admin/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default nextConfig;
