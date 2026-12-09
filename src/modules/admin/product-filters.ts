/**
 * خواندن فیلترهای فهرست محصولات پنل از نشانی صفحه.
 *
 * صفحهٔ فهرست و خروجی اکسل هر دو از همین تابع می‌خوانند تا فایل دانلودی دقیقاً
 * همان چیزی باشد که مدیر روی صفحه می‌بیند. مقدار ناشناخته در نشانی دور ریخته
 * می‌شود، نه اینکه به enum یا ستون uuid پایگاه داده برسد و صفحه را بیاندازد.
 */
import {
  priceModeEnum,
  productStatusEnum,
  stockStatusEnum,
  type PriceMode,
  type ProductStatus,
  type StockStatus,
} from "@/db/schema";

type RawParams = Record<string, string | string[] | undefined>;

/** ترتیب‌های فهرست محصولات؛ اولی پیش‌فرض است */
export const PRODUCT_SORTS = {
  updated: "آخرین ویرایش",
  newest: "تازه‌ترین",
  views: "پربازدیدترین",
  orders: "پرسفارش‌ترین",
  name: "نام (الفبا)",
} as const;
export type ProductSort = keyof typeof PRODUCT_SORTS;

/** فیلتر عکس: «بی‌عکس» یعنی جز طرح SVG جایگزین هیچ عکسی ندارد */
export const PRODUCT_PHOTO_FILTERS = {
  missing: "بی‌عکس",
  has: "عکس‌دار",
} as const;
export type ProductPhotoFilter = keyof typeof PRODUCT_PHOTO_FILTERS;

/**
 * کمبودهای اطلاعات محصول — همان چیزهایی که صفحهٔ «سلامت کاتالوگ» می‌شمارد و
 * از آنجا به فهرست فیلترشده لینک می‌دهد. «بی‌توضیحات» یعنی توضیح کامل خالی
 * است (خلاصهٔ کوتاه حساب نمی‌شود چون جای توضیح فنی را نمی‌گیرد).
 */
export const PRODUCT_GAP_FILTERS = {
  specs: "بی‌مشخصات فنی",
  description: "بی‌توضیحات",
  brand: "بی‌برند",
} as const;
export type ProductGapFilter = keyof typeof PRODUCT_GAP_FILTERS;

export type ProductListFilters = {
  q?: string;
  status?: ProductStatus;
  categoryId?: string;
  brandId?: string;
  stock?: StockStatus;
  priceMode?: PriceMode;
  photo?: ProductPhotoFilter;
  gap?: ProductGapFilter;
  sort?: ProductSort;
};

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const uuidOrUndefined = (v: string | undefined) => (v && UUID.test(v) ? v : undefined);

function oneOf<T extends string>(values: readonly T[], v: string | undefined): T | undefined {
  return values.find((value) => value === v);
}

export function parseProductFilters(params: RawParams): ProductListFilters & { page: number } {
  const sort = oneOf(Object.keys(PRODUCT_SORTS) as ProductSort[], first(params.sort));
  return {
    q: first(params.q)?.trim() || undefined,
    status: oneOf(productStatusEnum.enumValues, first(params.status)),
    categoryId: uuidOrUndefined(first(params.categoryId)),
    brandId: uuidOrUndefined(first(params.brandId)),
    stock: oneOf(stockStatusEnum.enumValues, first(params.stock)),
    priceMode: oneOf(priceModeEnum.enumValues, first(params.priceMode)),
    photo: oneOf(Object.keys(PRODUCT_PHOTO_FILTERS) as ProductPhotoFilter[], first(params.photo)),
    gap: oneOf(Object.keys(PRODUCT_GAP_FILTERS) as ProductGapFilter[], first(params.gap)),
    sort: sort === "updated" ? undefined : sort,
    page: Math.max(1, Number(first(params.page) ?? 1) || 1),
  };
}

/** همان فیلترها به شکل پارامتر نشانی (برای لینک‌ها، صفحه‌بندی و خروجی) */
export function productFilterQuery(filters: ProductListFilters): Record<string, string | undefined> {
  return {
    q: filters.q,
    status: filters.status,
    categoryId: filters.categoryId,
    brandId: filters.brandId,
    stock: filters.stock,
    priceMode: filters.priceMode,
    photo: filters.photo,
    gap: filters.gap,
    sort: filters.sort,
  };
}
