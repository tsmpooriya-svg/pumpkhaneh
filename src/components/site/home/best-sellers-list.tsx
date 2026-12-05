import Link from "next/link";

import { STOCK_STATUS } from "@/lib/constants";
import { cn, toFaDigits } from "@/lib/utils";
import type { ProductCardData } from "@/modules/catalog/queries";

import { ProductPhoto } from "../product-photo";

/**
 * پرفروش‌ها روی گوشی: دستهٔ کارت‌هایی که با اسکرول روی هم می‌نشینند.
 * ایده از «Scroll Stacking Cards» در 21st.dev
 * (https://21st.dev/@kedhareswer/components/tilt-stack-scroll)، ولی فقط با
 * position: sticky و بی‌کتابخانه: هر کارت کمی پایین‌تر از قبلی می‌چسبد تا لبهٔ
 * کارت‌های زیرین مثل برگه‌های یک پوشه پیدا بماند.
 * شکل کارت مثل برچسب فلزی قطعه است: گوشهٔ بالا بریده، عدد رتبهٔ مسی بزرگ.
 */
export function BestSellersStack({ products, className }: { products: ProductCardData[]; className?: string }) {
  return (
    <ol aria-label="پرفروش‌ترین‌ها" className={cn("relative", className)}>
      {products.map((product, index) => {
        const rank = index + 1;
        const inStock = product.stockStatus === "IN_STOCK" || product.stockStatus === "LOW_STOCK";
        return (
          <li
            key={product.id}
            className="bs-stack-item sticky pb-4 last:pb-0"
            style={{ top: `calc(var(--header-h) + 1rem + ${index * 0.85}rem)`, zIndex: index + 1 }}
          >
            <Link
              href={`/products/${product.slug}`}
              className="bs-tag press group relative block overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] shadow-[0_-12px_30px_-12px_rgb(0_0_0/0.7)]"
            >
              {/* نوار بالایی: رتبه، برند و موجودی — همان لبه‌ای که در دسته پیدا می‌ماند */}
              <span className="flex items-center justify-between gap-3 px-4 pb-3 pt-3 ps-10">
                <span className="flex items-center gap-2 text-micro text-[var(--fg-secondary)]">
                  <span
                    className={cn("size-1.5 rounded-full", inStock ? "bg-[var(--ok)]" : "bg-[var(--fg-subtle)]")}
                    aria-hidden
                  />
                  {STOCK_STATUS[product.stockStatus].label}
                </span>
                {product.brandName && <span className="truncate text-micro text-[var(--fg-subtle)]">{product.brandName}</span>}
              </span>

              <span className="grid grid-cols-[1fr_auto] items-end gap-3 px-4">
                <span className="relative aspect-[16/10] overflow-hidden rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)]">
                  {product.imageUrl && (
                    <ProductPhoto src={product.imageUrl} alt="" backdrop={product.imageBackdrop} sizes="60vw" />
                  )}
                </span>
                <span
                  data-lit={rank <= 3 || undefined}
                  aria-label={`رتبهٔ ${toFaDigits(rank)}`}
                  className="pcard-rank -mb-2 w-16 text-center font-display text-7xl font-black leading-none"
                >
                  {toFaDigits(rank)}
                </span>
              </span>

              <span className="flex items-end justify-between gap-3 p-4">
                <span className="min-w-0">
                  <span className="clamp-2 text-base font-semibold leading-7 text-[var(--fg-primary)]">{product.name}</span>
                  {product.model && (
                    <span className="mt-2 inline-block rounded-sm border border-[var(--border-brand)] px-2 py-0.5 font-mono text-micro tracking-wider text-[var(--brand-text)]">
                      {product.model}
                    </span>
                  )}
                </span>
                <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-meta font-medium text-[var(--brand-text)]">
                  استعلام قیمت
                  <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                    <path d="M10 3 5 8l5 5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
