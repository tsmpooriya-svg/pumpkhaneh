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

import { eq, isNotNull, or } from "drizzle-orm";
import { cache } from "react";

import { db } from "@/db";
import { brands, categories, products } from "@/db/schema";
import { normalizeSearchText } from "@/lib/search-text";
import { synonymKeys } from "@/modules/catalog/search-synonyms";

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

/* ------------------------- غلط تایپی واژه‌های کالا ------------------------- */

/*
  نام برند تنها جای غلط تایپی نیست. «پمب آب»، «منبع انبصاط»، «مکانیکال سیال»،
  «طبقاطی»، «فلوتور» و «سانتریفوژ» همه «چیزی پیدا نشد» می‌دادند، در حالی که
  صدها کالای درست داریم. واژه‌نامه از خود نام محصول‌ها و دسته‌ها ساخته می‌شود،
  پس چیزی جز آنچه واقعاً در فروشگاه هست پیشنهاد نمی‌شود.
*/

/**
 * حرف‌هایی که در فارسی هم‌صدا یا هم‌شکل‌اند و مردم جابه‌جا تایپ می‌کنند
 * (پ/ب روی صفحه‌کلید عربی، ص/س، ط/ت…). دو واژه که بعد از این تا شدن یکی
 * شوند، همان واژه‌اند — حتی اگر کوتاه باشند («پمب» ← «پمپ»).
 */
const PHONETIC_FOLD: Readonly<Record<string, string>> = {
  پ: "ب",
  چ: "ج",
  ژ: "ز",
  گ: "ک",
  ص: "س",
  ث: "س",
  ط: "ت",
  ذ: "ز",
  ض: "ز",
  ظ: "ز",
  ح: "ه",
  ة: "ه",
};

export function phoneticFold(word: string): string {
  let out = "";
  for (const char of word) out += PHONETIC_FOLD[char] ?? char;
  return out;
}

/** واژهٔ کوتاه‌تر از این فقط با تا شدن آوایی اصلاح می‌شود، نه با فاصلهٔ ویرایشی */
const MIN_VOCAB_EDIT_LENGTH = 4;
const MIN_VOCAB_WORD_LENGTH = 3;

type Vocabulary = {
  /** واژه ← چند بار در نام‌ها آمده (برای انتخاب میان چند گزینهٔ هم‌فاصله) */
  counts: Map<string, number>;
  /** تا‌شدهٔ آوایی ← پرتکرارترین واژهٔ همان شکل */
  byFold: Map<string, string>;
  /** همهٔ واژه‌ها پشت هم، برای این‌که بفهمیم واژهٔ کاربر بخشی از واژه‌ای هست یا نه */
  joined: string;
};

let vocabularyCache: { at: number; vocabulary: Vocabulary } | null = null;

const loadVocabulary = cache(async (): Promise<Vocabulary> => {
  if (vocabularyCache && Date.now() - vocabularyCache.at < BRAND_NAMES_TTL_MS) {
    return vocabularyCache.vocabulary;
  }
  const [productRows, categoryRows] = await Promise.all([
    db.select({ name: products.name }).from(products).where(eq(products.status, "PUBLISHED")),
    db.select({ name: categories.name }).from(categories),
  ]);

  const counts = new Map<string, number>();
  const add = (word: string, weight = 1) => {
    if (/^[\d.\-/]+$/.test(word) || [...word].length < MIN_VOCAB_WORD_LENGTH) return;
    counts.set(word, (counts.get(word) ?? 0) + weight);
  };
  for (const row of [...productRows, ...categoryRows]) {
    for (const word of normalizeSearchText(row.name).toLowerCase().split(/[\s()،,:«»"/]+/)) {
      if (word) add(word);
    }
  }
  // هم‌معنی‌ها («سانتریفیوژ») هم واژهٔ درست‌اند، هرچند در نام محصولی نیامده باشند
  for (const key of synonymKeys()) add(key, 50);

  const byFold = new Map<string, string>();
  for (const [word, n] of counts) {
    const fold = phoneticFold(word);
    const current = byFold.get(fold);
    if (!current || (counts.get(current) ?? 0) < n) byFold.set(fold, word);
  }

  const vocabulary = { counts, byFold, joined: ` ${[...counts.keys()].join(" ")} ` };
  vocabularyCache = { at: Date.now(), vocabulary };
  return vocabulary;
});

/**
 * نزدیک‌ترین واژهٔ فروشگاه به واژهٔ کاربر، یا null.
 *
 * واژه‌ای که خودش (یا بخشی از واژه‌ای) در نام‌ها هست، دست نمی‌خورد — جستجوی
 * زیررشته‌ای پیدایش می‌کند و اصلاحش فقط نتیجهٔ درست را خراب می‌کرد.
 */
export function closestVocabularyWord(token: string, vocabulary: Vocabulary): string | null {
  const word = token.toLowerCase();
  if ([...word].length < MIN_VOCAB_WORD_LENGTH || /\d/.test(word)) return null;
  if (vocabulary.joined.includes(word)) return null;

  const folded = vocabulary.byFold.get(phoneticFold(word));
  if (folded) return folded;

  const length = [...word].length;
  if (length < MIN_VOCAB_EDIT_LENGTH) return null;

  let best: { word: string; distance: number; count: number } | null = null;
  for (const [candidate, count] of vocabulary.counts) {
    const candidateLength = [...candidate].length;
    if (Math.abs(candidateLength - length) > 2 || candidateLength < MIN_VOCAB_EDIT_LENGTH) continue;
    const distance = editDistance(phoneticFold(word), phoneticFold(candidate));
    if (distance > allowedDistance(candidateLength)) continue;
    if (!best || distance < best.distance || (distance === best.distance && count > best.count)) {
      best = { word: candidate, distance, count };
    }
  }
  return best?.word ?? null;
}

/**
 * واژه‌های جستجو با غلط تایپی اصلاح‌شده: اول نام برند، بعد واژه‌های نام کالا و
 * دسته. فقط وقتی صدا زده می‌شود که جستجوی اصلی هیچ نتیجه‌ای نداده؛ اگر هیچ
 * واژه‌ای عوض نشد null برمی‌گردد.
 */
export async function correctSearchTypos(tokens: readonly string[]): Promise<string[] | null> {
  const [names, vocabulary] = await Promise.all([loadBrandNames(), loadVocabulary()]);
  let changed = false;
  const corrected = tokens.map((token) => {
    const fix = closestName(token, names) ?? closestVocabularyWord(token, vocabulary);
    if (!fix) return token;
    changed = true;
    return fix;
  });
  return changed ? corrected : null;
}
