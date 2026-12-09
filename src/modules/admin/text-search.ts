/**
 * =============================================================================
 *  جستجوی متنی پنل مدیریت
 * =============================================================================
 *  جستجوی سفارش‌ها، مشتری‌ها، محصولات، مطالب و تیکت‌ها قبلاً همان متن خام را
 *  در `ilike '%…%'` می‌گذاشت. کارشناس فروش با کیبورد فارسی تایپ می‌کند، پس:
 *    • شمارهٔ «۰۹۱۲۳۴۵۶۷۸۹» (ارقام فارسی) هیچ مشتری‌ای پیدا نمی‌کرد، چون شماره‌ها
 *      با رقم لاتین ذخیره می‌شوند؛
 *    • «علي» یا «شرکت كیان» با ي/ك عربی (کپی از واتس‌اپ) پیدا نمی‌شد؛
 *    • «+98 912…» یا «0912 345 6789» (فاصله‌دار، همان‌طور که روی کارت ویزیت
 *      است) پیدا نمی‌شد؛
 *    • «علی رضایی» در برابر «رضایی علی» یا «پمپ لئو» در برابر «پمپ آب لئو»
 *      چیزی نمی‌داد، چون کل عبارت باید پشت‌سرهم می‌آمد؛
 *    • «۵۰%» یا «_» در جستجو الگوی LIKE حساب می‌شد.
 *
 *  اینجا همان یکسان‌سازی جستجوی سایت (`lib/search-text`) به کار می‌رود: هر
 *  واژه باید در یکی از ستون‌ها باشد (AND بین واژه‌ها، OR بین ستون‌ها).
 * =============================================================================
 */
import { and, or, type AnyColumn, type SQL } from "drizzle-orm";

import {
  compactModelText,
  escapeLikePattern,
  looksLikeModelCode,
  matchesCompactPattern,
  matchesPattern,
  normalizeSearchText,
  searchTokens,
} from "@/lib/search-text";

type TextSearchOptions = {
  /** ستون‌های متنی که هر واژه می‌تواند در یکی‌شان باشد */
  columns: AnyColumn[];
  /** ستون‌های کد مدل/SKU که «BL20-4» باید «BL 20-4»شان را هم پیدا کند */
  modelColumns?: AnyColumn[];
  /** شرط‌های دیگر برای یک الگوی LIKE (مثلاً جستجو در متن پیام‌های تیکت) */
  extra?: (pattern: string) => SQL[];
};

/**
 * شماره تلفن را یک واژه می‌کند و به شکل ذخیره‌شده (09…) درمی‌آورد. فقط وقتی
 * کل عبارت شبیه شماره است — رقم، فاصله، خط تیره، پرانتز و + — تا عبارت
 * «پمپ 2 اینچ» شکسته نماند.
 */
export function phoneSearchTerm(raw: string): string | null {
  const text = normalizeSearchText(raw).trim();
  if (!/^[\d\s+()\-]+$/.test(text)) return null;
  let digits = text.replace(/[^\d+]/g, "");
  if (digits.replace(/\D/g, "").length < 4) return null;
  if (digits.startsWith("+98")) digits = `0${digits.slice(3)}`;
  else if (digits.startsWith("0098")) digits = `0${digits.slice(4)}`;
  else if (/^98\d{10}$/.test(digits)) digits = `0${digits.slice(2)}`;
  return digits.replace(/\+/g, "");
}

/**
 * واژه‌های عبارت جستجو (حداکثر ۶)؛ هر واژه یک یا چند شکلِ هم‌ارز دارد. عبارت
 * شبیه شماره یک واژه است با دو شکل: بی‌جداکننده (برای تلفن: «0912 345 6789»)
 * و همان‌طور که تایپ شده (برای شمارهٔ پرونده: «1405-0012»).
 */
export function adminSearchTokens(raw: string): string[][] {
  const phone = phoneSearchTerm(raw);
  if (phone) return [[...new Set([phone, normalizeSearchText(raw).trim()])]];
  return searchTokens(raw).map((token) => [token]);
}

/** شرط WHERE برای جستجوی متنی پنل، یا undefined اگر عبارت خالی باشد */
export function adminTextSearch(raw: string | undefined, options: TextSearchOptions): SQL | undefined {
  if (!raw?.trim()) return undefined;
  const tokens = adminSearchTokens(raw);
  if (tokens.length === 0) return undefined;

  const perToken = tokens.map((variants) => or(...variants.flatMap((token) => tokenConditions(token, options)))!);

  return and(...perToken);
}

function tokenConditions(token: string, options: TextSearchOptions): SQL[] {
  const pattern = `%${escapeLikePattern(token)}%`;
  const conditions: SQL[] = [
    ...options.columns.map((column) => matchesPattern(column, pattern)),
    ...(options.modelColumns ?? []).map((column) => matchesPattern(column, pattern)),
    ...(options.extra?.(pattern) ?? []),
  ];
  if (options.modelColumns?.length && looksLikeModelCode(token)) {
    const compact = `%${escapeLikePattern(compactModelText(token))}%`;
    conditions.push(...options.modelColumns.map((column) => matchesCompactPattern(column, compact)));
  }
  return conditions;
}
