import Link from "next/link";

import { STOCK_STATUS } from "@/lib/constants";
import { cn, toFaDigits } from "@/lib/utils";
import type { ProductCardData } from "@/modules/catalog/queries";

import { ProductPhoto } from "../product-photo";

/**
 * پرفروش‌ها روی گوشی: فهرست رتبه‌بندی به‌جای ردیف افقی کارت‌ها.
 * ساختار از «Leaderboard Rankings» در 21st.dev
 * (https://21st.dev/@trophyso/components/leaderboard-rankings) گرفته شده:
 * یک قاب با ردیف‌های جداشده، عدد رتبه، تصویر کوچک، اسم و توضیح زیرش.
 * رنگ و فونت همان تم مسی سایت است؛ سه رتبهٔ اول عدد پرشده دارند.
 */
export function BestSellersList({ products, className }: { products: ProductCardData[]; className?: string }) {
  return (
    <ol
      aria-label="فهرست پرفروش‌ترین‌ها"
      className={cn(
        "divide-y divide-[var(--border-subtle)] overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elev-1)]",
        className,
      )}
    >
      {products.map((product, index) => {
        const rank = index + 1;
        const inStock = product.stockStatus === "IN_STOCK" || product.stockStatus === "LOW_STOCK";
        return (
          <li key={product.id}>
            <Link
              href={`/products/${product.slug}`}
              className={cn(
                "press flex items-center gap-3 px-3 py-3 transition-colors active:bg-[var(--bg-elev-2)]",
                rank === 1 && "bg-[color-mix(in_oklab,var(--brand)_7%,transparent)] py-4",
              )}
            >
              <span
                data-lit={rank <= 3 || undefined}
                aria-label={`رتبهٔ ${toFaDigits(rank)}`}
                className={cn(
                  "pcard-rank w-8 shrink-0 text-center font-display font-black leading-none",
                  rank === 1 ? "text-5xl" : "text-4xl",
                )}
              >
                {toFaDigits(rank)}
              </span>

              <span
                className={cn(
                  "relative shrink-0 overflow-hidden rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)]",
                  rank === 1 ? "size-20" : "size-16",
                )}
              >
                {product.imageUrl && (
                  <ProductPhoto src={product.imageUrl} alt="" backdrop={product.imageBackdrop} sizes="80px" />
                )}
              </span>

              <span className="min-w-0 flex-1">
                {product.brandName && (
                  <span className="block truncate text-micro text-[var(--fg-subtle)]">{product.brandName}</span>
                )}
                <span className="clamp-2 text-sm font-semibold leading-6 text-[var(--fg-primary)]">{product.name}</span>
                <span className="mt-1 flex items-center gap-2 text-micro text-[var(--fg-secondary)]">
                  {product.model && (
                    <span className="truncate font-mono tracking-wider text-[var(--brand-text)]">{product.model}</span>
                  )}
                  <span className="inline-flex shrink-0 items-center gap-1">
                    <span
                      className={cn("size-1.5 rounded-full", inStock ? "bg-[var(--ok)]" : "bg-[var(--fg-subtle)]")}
                      aria-hidden
                    />
                    {STOCK_STATUS[product.stockStatus].label}
                  </span>
                </span>
              </span>

              <svg
                viewBox="0 0 16 16"
                className="size-4 shrink-0 text-[var(--fg-subtle)]"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden
              >
                <path d="M10 3 5 8l5 5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
