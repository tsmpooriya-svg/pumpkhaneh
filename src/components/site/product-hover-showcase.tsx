"use client";

import Link from "next/link";
import * as React from "react";

import { STOCK_STATUS } from "@/lib/constants";
import { cn, formatPrice } from "@/lib/utils";
import type { ProductCardData } from "@/modules/catalog/queries";

import { ProductPhoto } from "./product-photo";

/**
 * =============================================================================
 *  ویترین اشاره‌ای محصولات — فقط دسکتاپ (محصولات مشابه، صفحهٔ برند)
 * =============================================================================
 *  از «Product Hover Showcase» در 21st.dev
 *  (https://21st.dev/@wrapcoders/components/product-hover-showcase): بالای
 *  پنل نام و توضیح کالای فعال، وسط عکس درشتش که آرام بالا و پایین می‌رود و
 *  بازتابش روی زمین پیداست، پایین ردیف بندانگشتی‌ها که با بردن ماوس روی هر
 *  کدام کالای وسط عوض می‌شود.
 *
 *  تفاوت‌ها: بی framer-motion (جابه‌جایی‌ها با کلید React و انیمیشن CSS)،
 *  راست‌به‌چپ، رنگ‌ها و نور پشت عکس مسی، و دکمهٔ خرید به صفحهٔ همان کالا می‌رود.
 *  با «حرکت کمتر» شناور شدن و محو شدن خاموش است.
 * =============================================================================
 */
export function ProductHoverShowcase({
  products,
  label = "محصولات مشابه",
  className,
}: {
  products: ProductCardData[];
  /** برچسب صفحه‌خوان برای ویترین و ردیف بندانگشتی‌ها */
  label?: string;
  className?: string;
}) {
  const [active, setActive] = React.useState(0);
  const thumbs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const product = products[active] ?? products[0];
  if (!product) return null;

  const hasPrice = product.priceMode === "PUBLIC" && product.price;
  const blurb = product.shortDescription ?? product.keySpecs.map((s) => `${s.label}: ${s.value}${s.unit ? ` ${s.unit}` : ""}`).join(" · ");

  function onKeyDown(event: React.KeyboardEvent, index: number) {
    // راست‌به‌چپ: چپ یعنی بعدی
    const delta = event.key === "ArrowLeft" ? 1 : event.key === "ArrowRight" ? -1 : 0;
    if (!delta) return;
    event.preventDefault();
    const next = (index + delta + products.length) % products.length;
    setActive(next);
    thumbs.current[next]?.focus();
  }

  return (
    <div
      role="region"
      aria-label={`ویترین ${label}`}
      className={cn(
        "relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] shadow-[var(--shadow-lg)]",
        className,
      )}
    >
      <div aria-hidden className="showcase-glow pointer-events-none absolute -top-24 left-1/2 size-96 -translate-x-1/2 rounded-full blur-3xl" />

      <div className="relative z-10 flex items-start justify-between gap-8 p-8">
        <div key={`${product.id}-text`} className="showcase-swap max-w-xl">
          <p className="text-micro font-medium tracking-wide text-[var(--fg-subtle)]">
            {[product.brandName, product.categoryName].filter(Boolean).join(" · ")}
          </p>
          <h3 className="mt-2 font-display text-3xl font-black leading-[1.35] xl:text-4xl">{product.name}</h3>
          {product.model && (
            <p className="mt-2 font-mono text-sm tracking-wider text-[var(--brand-text)]">
              <span dir="ltr">{product.model}</span>
            </p>
          )}
          {blurb && <p className="mt-3 clamp-2 text-meta leading-7 text-[var(--fg-muted)]">{blurb}</p>}
        </div>

        <div className="flex shrink-0 items-center gap-5 pt-1">
          <div key={`${product.id}-price`} className="showcase-swap text-start">
            {hasPrice ? (
              <span className="font-display text-2xl font-light tabular-nums xl:text-3xl">{formatPrice(product.price)}</span>
            ) : (
              <span className="text-sm text-[var(--fg-secondary)]">{STOCK_STATUS[product.stockStatus].label}</span>
            )}
          </div>
          <Link
            href={`/products/${product.slug}`}
            className="press group/cta inline-flex h-11 items-center gap-2 rounded-md bg-[var(--brand)] px-6 text-sm font-medium text-[var(--fg-on-brand)] transition-[background-color,box-shadow] duration-300 hover:bg-[var(--brand-hover)] hover:shadow-[var(--shadow-brand)]"
          >
            {hasPrice ? "دیدن و سفارش" : "استعلام قیمت"}
            <svg viewBox="0 0 16 16" className="size-3.5 transition-transform duration-200 group-hover/cta:-translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <path d="M10 3 5 8l5 5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        </div>
      </div>

      {/* صحنهٔ وسط: عکس درشت، سایهٔ کف و بازتاب */}
      <div className="relative flex h-[340px] items-center justify-center xl:h-[380px]">
        <span aria-hidden className="absolute bottom-6 left-1/2 h-6 w-1/2 -translate-x-1/2 rounded-full bg-black/40 blur-xl" />
        <div key={product.id} className="showcase-stage relative h-full w-full max-w-[520px] px-6 pb-10">
          <div className="showcase-float relative h-full overflow-hidden rounded-xl border border-[var(--border-subtle)]">
            {product.imageUrl && (
              <ProductPhoto src={product.imageUrl} alt={product.name} backdrop={product.imageBackdrop} sizes="520px" />
            )}
          </div>
          {product.imageUrl && (
            <div aria-hidden className="showcase-reflection pointer-events-none absolute inset-x-12 -bottom-2 h-12 overflow-hidden rounded-xl opacity-25 blur-[1px]">
              <div className="relative h-[340px] -scale-y-100 xl:h-[380px]">
                <ProductPhoto src={product.imageUrl} alt="" backdrop={product.imageBackdrop} sizes="520px" />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* بندانگشتی‌ها */}
      <div role="tablist" aria-label={label} className="relative z-10 grid grid-cols-6 gap-3 px-6 pb-6 pt-2">
        {products.map((item, index) => {
          const selected = index === active;
          return (
            <button
              key={item.id}
              ref={(el) => {
                thumbs.current[index] = el;
              }}
              type="button"
              role="tab"
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              onMouseEnter={() => setActive(index)}
              onFocus={() => setActive(index)}
              onClick={() => setActive(index)}
              onKeyDown={(e) => onKeyDown(e, index)}
              className={cn(
                "relative flex flex-col items-stretch rounded-xl border p-2 text-start outline-none transition-[background-color,border-color,translate,box-shadow] duration-200 focus-visible:ring-2 focus-visible:ring-[var(--brand)]",
                selected
                  ? "z-20 -translate-y-3 border-[var(--border-brand)] bg-[var(--bg-elev-3)] shadow-[var(--shadow-lg)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-elev-1)] hover:bg-[var(--bg-elev-3)]",
              )}
            >
              {selected && <span aria-hidden className="absolute -top-px inset-x-4 h-0.5 rounded-full bg-[var(--brand)]" />}
              <span className="relative block aspect-[4/3] overflow-hidden rounded-md bg-[var(--bg-inset)]">
                {item.imageUrl && <ProductPhoto src={item.imageUrl} alt="" backdrop={item.imageBackdrop} sizes="160px" />}
              </span>
              <span className={cn("mt-2 truncate text-micro font-semibold", selected ? "text-[var(--fg-primary)]" : "text-[var(--fg-secondary)]")}>
                {item.name}
              </span>
              <span className="truncate text-micro text-[var(--fg-subtle)]">
                {item.priceMode === "PUBLIC" && item.price ? formatPrice(item.price) : "استعلامی"}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
