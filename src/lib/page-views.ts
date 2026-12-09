import "server-only";

import { createHash, randomBytes } from "node:crypto";

import { sql } from "drizzle-orm";

import { db } from "@/db";
import { pageViews, settings, siteEvents } from "@/db/schema";

/**
 * =============================================================================
 *  ثبت بازدید صفحه
 * =============================================================================
 *  قاعده مثل ثبت جست‌وجو: **هرگز خطا پرتاب نمی‌کند.** آمار نباید هیچ صفحه‌ای را
 *  خراب کند؛ اگر درج شکست بخورد فقط در لاگ سرور می‌ماند.
 * =============================================================================
 */

/** مسیرهایی که اصلاً شمرده نمی‌شوند */
const IGNORED = [/^\/admin/, /^\/api/, /^\/media/, /^\/_next/];

/**
 * ربات‌های شناخته‌شده.
 *
 * چون ثبت از سمت مرورگر انجام می‌شود، خزندهٔ بدون جاوااسکریپت اصلاً به اینجا
 * نمی‌رسد. این فهرست برای آن‌هایی است که جاوااسکریپت اجرا می‌کنند و اگر شمرده
 * شوند، «پربازدیدترین محصول» را به چیزی تبدیل می‌کنند که هیچ آدمی ندیده.
 */
const BOT = /bot|crawler|spider|crawling|headless|lighthouse|preview|monitor|curl|wget|python-requests/i;

/** طول درهم — ۱۶ نویسهٔ hex برای شمارش روزانه بیش از کافی است */
const HASH_LEN = 16;

/**
 * نوع صفحه از روی مسیر.
 *
 * یک بار همین‌جا تعیین می‌شود تا گزارش مجبور نباشد رشته تجزیه کند. ترتیب مهم
 * است: بلندترین پیشوند اول.
 */
export function pathKind(path: string): string {
  if (path === "/") return "home";
  if (path.startsWith("/products/")) return "product";
  if (path.startsWith("/products")) return "catalog";
  if (path.startsWith("/brands/")) return "brand";
  if (path.startsWith("/news/")) return "news";
  if (path.startsWith("/solutions/")) return "solution";
  if (path.startsWith("/quote")) return "quote";
  if (path.startsWith("/contact")) return "contact";
  return "page";
}

/** کلید نمکِ امروز در جدول تنظیمات */
const saltKey = (day: string) => `analytics:salt:${day}`;

/** تاریخ به وقت تهران — «امروز» باید همان روزی باشد که مدیر سایت می‌بیند */
export function today(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran" }).format(new Date());
}

/**
 * نمکِ امروز را می‌گیرد و اگر نبود می‌سازد.
 *
 * درج با `on conflict do nothing` انجام می‌شود و بعد دوباره خوانده می‌شود: اگر
 * دو درخواست هم‌زمان اولین بازدید روز باشند، هر دو باید به یک نمک برسند، وگرنه
 * همان بازدیدکننده دو بار شمرده می‌شود.
 *
 * نمک روز قبل عمداً پاک نمی‌شود — چند ردیف کوچک است و نگه‌داشتنش یعنی گزارشِ
 * روزهای گذشته هم قابل بازتولید می‌ماند. چیزی که پاک می‌شود هم قابل بازگرداندن
 * نیست، پس پاک‌کردنش هیچ چیزی را امن‌تر نمی‌کند.
 */
/** نگه‌داری آمار: ۴۰۰ روز، کافی برای مقایسهٔ سال‌به‌سال */
const RETENTION_DAYS = 400;

async function pruneOldViews(): Promise<void> {
  try {
    await db.delete(pageViews).where(sql`${pageViews.createdAt} < now() - make_interval(days => ${RETENTION_DAYS})`);
    await db.delete(siteEvents).where(sql`${siteEvents.createdAt} < now() - make_interval(days => ${RETENTION_DAYS})`);
  } catch (error) {
    console.error("[page-views] پاک‌سازی بازدیدهای قدیمی انجام نشد:", error);
  }
}

async function dailySalt(day: string): Promise<string> {
  const key = saltKey(day);

  const existing = await db
    .select({ value: settings.value })
    .from(settings)
    .where(sql`${settings.key} = ${key}`)
    .limit(1);
  if (existing[0]) return String(existing[0].value);

  const fresh = randomBytes(32).toString("hex");
  await db
    .insert(settings)
    .values({ key, value: fresh, group: "analytics", label: `نمک آمار ${day}` })
    .onConflictDoNothing();

  // روزی یک بار (با ساخته شدن نمک امروز) ردیف‌های قدیمی پاک می‌شوند تا جدول بی‌پایان بزرگ نشود
  await pruneOldViews();

  const settled = await db
    .select({ value: settings.value })
    .from(settings)
    .where(sql`${settings.key} = ${key}`)
    .limit(1);
  return settled[0] ? String(settled[0].value) : fresh;
}

/** فقط دامنه — نشانی کامل می‌تواند عبارت جست‌وجو یا شناسهٔ کارزار را با خود بیاورد */
export function referrerHost(referrer: string | null, selfHost: string | null): string | null {
  if (!referrer) return null;
  try {
    const host = new URL(referrer).hostname.replace(/^www\./, "").toLowerCase();
    // ورود از صفحهٔ دیگری از همین سایت ارجاع بیرونی نیست
    if (!host || (selfHost && host === selfHost.replace(/^www\./, "").toLowerCase())) return null;
    return host.slice(0, 120);
  } catch {
    return null;
  }
}

/** مسیر تمیز و پذیرفتنی، یا null — همان قاعده برای بازدید و رویداد */
function cleanPath(raw: string): string | null {
  const path = raw.split("?")[0]?.split("#")[0] ?? "";
  if (!path.startsWith("/") || path.length > 200) return null;
  // فقط نویسه‌های یک مسیر واقعی (لاتین، فارسی، درصدِ کدگذاری، نقطه و خط‌تیره)
  if (!/^\/[A-Za-z0-9\-_.~%\/\u0600-\u06FF\u200c]*$/.test(path)) return null;
  if (IGNORED.some((re) => re.test(path))) return null;
  return path;
}

/**
 * درهم روزانهٔ بازدیدکننده.
 *
 * IP و مرورگر فقط از همین‌جا رد می‌شوند و هیچ‌وقت نوشته نمی‌شوند. نمک در
 * ابتدای ورودی می‌آید تا درهم بدون دانستن آن قابل بازسازی نباشد.
 */
async function visitorHash(ip: string | null, userAgent: string | null): Promise<string> {
  const salt = await dailySalt(today());
  return createHash("sha256")
    .update(`${salt}|${ip ?? "?"}|${userAgent ?? "?"}`)
    .digest("hex")
    .slice(0, HASH_LEN);
}

export async function recordView(input: {
  path: string;
  referrer: string | null;
  ip: string | null;
  userAgent: string | null;
  selfHost: string | null;
}): Promise<void> {
  const path = cleanPath(input.path);
  if (!path) return;
  if (input.userAgent && BOT.test(input.userAgent)) return;

  try {
    const visitor = await visitorHash(input.ip, input.userAgent);

    await db.insert(pageViews).values({
      path,
      kind: pathKind(path),
      referrerHost: referrerHost(input.referrer, input.selfHost),
      visitor,
    });
  } catch (error) {
    console.error("[page-views] ثبت بازدید انجام نشد:", error);
  }
}

/* --------------------------- رویدادهای قیف فروش --------------------------- */

/** کانال‌های تماسی که شمرده می‌شوند — هر مقدار دیگری دور ریخته می‌شود */
export const CONTACT_CHANNELS = ["tel", "whatsapp", "telegram", "email", "sms"] as const;

export type SiteEventInput =
  | { name: "cart_add"; detail: string }
  | { name: "contact_click"; detail: (typeof CONTACT_CHANNELS)[number] };

/**
 * ورودی خام مرورگر را به رویداد مجاز تبدیل می‌کند، یا null.
 *
 * هر چیزی که از مرورگر می‌آید ساختگی‌پذیر است؛ پس نام رویداد از فهرست بسته
 * است و نامک محصول فقط نویسه‌های نامک را می‌پذیرد.
 */
export function parseSiteEvent(name: unknown, detail: unknown): SiteEventInput | null {
  if (typeof detail !== "string") return null;
  // نامک‌ها لاتین یا فارسی‌اند («1-5-اسب-دو-اینچ-…»)
  if (name === "cart_add" && /^[a-z0-9\u0600-\u06FF][a-z0-9\-\u0600-\u06FF\u200c]{0,199}$/.test(detail)) {
    return { name, detail };
  }
  if (name === "contact_click") {
    const channel = CONTACT_CHANNELS.find((c) => c === detail);
    if (channel) return { name, detail: channel };
  }
  return null;
}

/** ثبت یک رویداد قیف. مثل recordView هرگز خطا پرتاب نمی‌کند. */
export async function recordEvent(input: {
  event: SiteEventInput;
  path: string;
  ip: string | null;
  userAgent: string | null;
}): Promise<void> {
  const path = cleanPath(input.path);
  if (!path) return;
  if (input.userAgent && BOT.test(input.userAgent)) return;

  try {
    const visitor = await visitorHash(input.ip, input.userAgent);
    await db.insert(siteEvents).values({
      name: input.event.name,
      detail: input.event.detail,
      path,
      visitor,
    });
  } catch (error) {
    console.error("[site-events] ثبت رویداد انجام نشد:", error);
  }
}
