/**
 * =============================================================================
 *  اصلاح غلط تایپی نام برند در جستجو
 * =============================================================================
 *  مشتری نام برند را همان‌طور که شنیده تایپ می‌کند: «pedrolo»، «پدرلو»،
 *  «shimje». جستجو تطبیق زیررشته‌ای است، پس یک حرف جاافتاده یعنی «چیزی پیدا
 *  نشد» — و مشتری‌ای که فکر می‌کند ما این برند را نداریم، می‌رود.
 *
 *  این فقط وقتی به کار می‌آید که جستجوی اصلی هیچ نتیجه‌ای نداده است: هر واژه‌ای
 *  که به نام یک برند (فارسی یا لاتین) خیلی نزدیک است، با همان نام عوض می‌شود و
 *  جستجو یک بار دیگر اجرا می‌شود. نتیجهٔ درست هیچ‌وقت عوض نمی‌شود.
 * =============================================================================
 */
import "server-only";

import { isNotNull, or } from "drizzle-orm";
import { cache } from "react";

import { db } from "@/db";
import { brands } from "@/db/schema";
import { normalizeSearchText } from "@/lib/search-text";

/** واژهٔ کوتاه‌تر از این را اصلاح نمی‌کنیم؛ «پمپ» نباید «پنتاکس» شود */
const MIN_TOKEN_LENGTH = 4;

const BRAND_NAMES_TTL_MS = 5 * 60_000;
let brandNamesCache: { at: number; names: string[] } | null = null;

/** فاصلهٔ ویرایشی (درج، حذف، جایگزینی) */
export function editDistance(a: string, b: string): number {
  const previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    let diagonal = previous[0]!;
    previous[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const above = previous[j]!;
      previous[j] = Math.min(
        above + 1,
        previous[j - 1]! + 1,
        diagonal + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      diagonal = above;
    }
  }
  return previous[b.length]!;
}

/** حداکثر فاصله‌ای که هنوز «همان نام با غلط تایپی» حساب می‌شود */
function allowedDistance(length: number): number {
  return length >= 7 ? 2 : 1;
}

/**
 * نزدیک‌ترین نام از میان candidates، اگر به اندازهٔ کافی نزدیک باشد.
 * تساوی یعنی واژه از قبل درست است و چیزی برنمی‌گردد.
 */
export function closestName(token: string, candidates: readonly string[]): string | null {
  const word = token.toLowerCase();
  if ([...word].length < MIN_TOKEN_LENGTH) return null;

  let best: { name: string; distance: number } | null = null;
  for (const candidate of candidates) {
    const name = candidate.toLowerCase();
    if (name === word) return null;
    if (Math.abs([...name].length - [...word].length) > 2) continue;
    const distance = editDistance(word, name);
    if (distance <= allowedDistance([...name].length) && (!best || distance < best.distance)) {
      best = { name, distance };
    }
  }
  return best?.name ?? null;
}

/** نام‌های برند (فارسی و لاتین)، یکسان‌شده و تک‌واژه‌ای */
const loadBrandNames = cache(async (): Promise<string[]> => {
  if (brandNamesCache && Date.now() - brandNamesCache.at < BRAND_NAMES_TTL_MS) {
    return brandNamesCache.names;
  }
  const rows = await db
    .select({ name: brands.name, latinName: brands.latinName })
    .from(brands)
    .where(or(isNotNull(brands.name), isNotNull(brands.latinName)));

  const names = new Set<string>();
  for (const row of rows) {
    for (const value of [row.name, row.latinName]) {
      if (!value) continue;
      for (const word of normalizeSearchText(value).split(/\s+/)) {
        if ([...word].length >= MIN_TOKEN_LENGTH) names.add(word.toLowerCase());
      }
    }
  }
  brandNamesCache = { at: Date.now(), names: [...names] };
  return brandNamesCache.names;
});

/**
 * واژه‌های جستجو با نام برندِ درست. اگر هیچ واژه‌ای عوض نشد null برمی‌گردد،
 * تا فراخواننده بداند جستجوی دوباره بی‌فایده است.
 */
export async function correctBrandTypos(tokens: readonly string[]): Promise<string[] | null> {
  const names = await loadBrandNames();
  let changed = false;
  const corrected = tokens.map((token) => {
    const fix = closestName(token, names);
    if (!fix) return token;
    changed = true;
    return fix;
  });
  return changed ? corrected : null;
}
