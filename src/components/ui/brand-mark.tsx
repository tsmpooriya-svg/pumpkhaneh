import Image from "next/image";

import { pal } from "@/lib/palette";
import { cn } from "@/lib/utils";

/**
 * نشان پمپ خانه — حرف P لوله‌ای با قطرهٔ مسی (لوگوی تازهٔ صاحب سایت، ۱۴۰۵).
 * با پالت آبی، نسخهٔ آبی همین لوگو (قطرهٔ آب) می‌آید.
 * PNG شفاف است؛ اندازه را با className (size-*) بدهید.
 *
 * `sizes` بزرگ‌ترین اندازهٔ نمایش (پیکسل CSS) است تا مرورگر نسخهٔ هم‌اندازه را
 * بگیرد. بدون آن srcset فقط 1x=256 و 2x=640 داشت و گوشی‌ها برای یک لوگوی
 * ۴۰ پیکسلی ۱۸KB می‌گرفتند (در Lighthouse موبایل همین لوگو LCP صفحه است).
 * پیش‌فرض ۴۸px همهٔ جاهای سایت (size-10 تا size-12) را پوشش می‌دهد؛ جای
 * بزرگ‌تر (مثل size-20 صفحهٔ ۴۰۴) مقدار خودش را می‌دهد.
 */
export function BrandMark({
  className,
  priority,
  sizes = "48px",
}: {
  className?: string;
  priority?: boolean;
  sizes?: string;
}) {
  return (
    <Image
      src={pal("/brand/p-icon.png", "/brand/p-icon-blue.png")}
      alt=""
      aria-hidden
      width={256}
      height={256}
      sizes={sizes}
      priority={priority}
      className={cn("shrink-0 select-none object-contain drop-shadow-[0_2px_8px_rgb(0_0_0/0.35)]", className)}
      draggable={false}
    />
  );
}
