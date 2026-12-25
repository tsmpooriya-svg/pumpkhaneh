/**
 * رنگ اصلی سایت. فقط همین یک کلمه را عوض کنید:
 *   "blue"   — آبی صنعتی، هم‌رنگ بدنهٔ پمپ
 *   "copper" — مسی (حالت قبلی سایت)
 *
 * رنگ‌های CSS حالت آبی در src/app/palette-blue.css است. پنل مدیریت و صفحهٔ
 * آتش‌نشانی رنگ خودشان را دارند و با این کلید عوض نمی‌شوند.
 */
export type Palette = "blue" | "copper";
export const PALETTE = "blue" as Palette;

/** برای رنگ‌هایی که داخل جاوااسکریپت‌اند (شیدر، سه‌بعدی، SVG) */
export function pal<T>(copper: T, blue: T): T {
  return PALETTE === "blue" ? blue : copper;
}
