"use client";

import Link from "next/link";
import * as React from "react";

import { STOCK_STATUS } from "@/lib/constants";
import { cn, faSpec, faUnit, formatPrice, toFaDigits } from "@/lib/utils";
import type { ProductCardData } from "@/modules/catalog/queries";

import { ProductPhoto } from "./product-photo";

/**
 * ویترین صفحهٔ برند — از «Profile Card Testimonial Carousel» در 21st.dev
 * (https://21st.dev/@arunachalam/components/profile-card-testimonial-carousel).
 *
 * همان چیدمان: عکس درشت یک طرف و کارت اطلاعات که روی لبه‌اش می‌نشیند، با
 * دکمه‌های قبلی/بعدی و نقطه‌ها زیرش، و جابه‌جایی محو. به‌جای آدم و نقل‌قول،
 * کالا: نام، مدل، توضیح کوتاه، مشخصات کلیدی به‌جای آیکون شبکه‌ها، قیمت و دکمه.
 */
export function ProductProfileCarousel({
  products,
  label,
  className,
}: {
  products: ProductCardData[];
  label: string;
  className?: string;
}) {
  const [active, setActive] = React.useState(0);
  const count = products.length;
  const product = products[active] ?? products[0];
  if (!product) return null;

  const go = (step: number) => setActive((i) => (i + step + count) % count);
  const inStock = product.stockStatus === "IN_STOCK" || product.stockStatus === "LOW_STOCK";
  const hasPrice = product.priceMode === "PUBLIC" && product.price != null;

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      className={cn("relative", className)}
      onKeyDown={(event) => {
        // RTL: فلش چپ یعنی بعدی
        if (event.key === "ArrowLeft") go(1);
        if (event.key === "ArrowRight") go(-1);
      }}
    >
      <div className="relative mx-auto flex max-w-5xl flex-col items-center md:flex-row md:items-center">
        {/* عکس */}
        <div key={`${product.id}-img`} className="profile-fade relative w-full max-w-sm shrink-0 md:w-[44%] md:max-w-none">
          <div className="relative aspect-square overflow-hidden rounded-3xl border border-[var(--border-subtle)] shadow-[0_30px_60px_-24px_rgb(0_0_0/0.8)]">
            {product.imageUrl && (
              <ProductPhoto src={product.imageUrl} alt={product.name} backdrop={product.imageBackdrop} sizes="(min-width: 768px) 420px, 90vw" />
            )}
            <span className="absolute start-4 top-4 rounded-full bg-black/55 px-2.5 py-1 font-mono text-micro text-white/85 backdrop-blur">
              {toFaDigits(active + 1)} از {toFaDigits(count)}
            </span>
          </div>
        </div>

        {/* کارت اطلاعات — روی لبهٔ عکس می‌نشیند */}
        <div
          key={`${product.id}-card`}
          className="profile-fade profile-card relative z-10 -mt-14 w-[92%] rounded-2xl p-5 sm:p-7 md:-ms-16 md:mt-0 md:w-auto md:flex-1"
        >
          <p className="flex flex-wrap items-center gap-x-2 text-micro text-[var(--fg-subtle)]">
            {product.brandName && <span className="font-semibold text-[var(--brand-text)]">{product.brandName}</span>}
            {product.brandName && <span aria-hidden>·</span>}
            <span>{product.categoryName}</span>
          </p>
          <h3 className="mt-2 font-display text-xl font-extrabold leading-snug sm:text-2xl">
            <Link href={`/products/${product.slug}`} className="hover:text-[var(--brand-text)]">
              {product.name}
            </Link>
          </h3>
          {product.model && (
            <p className="mt-1 font-mono text-sm tracking-wide text-[var(--fg-muted)]">
              <span dir="ltr">{product.model}</span>
            </p>
          )}
          {product.shortDescription && (
            <p className="mt-3 clamp-3 text-sm leading-7 text-[var(--fg-secondary)]">{product.shortDescription}</p>
          )}

          {product.keySpecs.length > 0 && (
            <dl className="mt-4 flex flex-wrap gap-2">
              {product.keySpecs.slice(0, 4).map((spec) => (
                <div
                  key={spec.label}
                  className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elev-3)] px-3 py-1.5 text-micro"
                >
                  <dt className="inline text-[var(--fg-subtle)]">{spec.label}: </dt>
                  <dd className="inline font-semibold text-[var(--fg-primary)]">
                    {faSpec(spec.value)}
                    {spec.unit && ` ${faUnit(spec.unit)}`}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-4">
            <div>
              <p className={cn("text-meta font-semibold", inStock ? "text-[var(--ok-text)]" : "text-[var(--fg-subtle)]")}>
                {inStock ? "موجود" : STOCK_STATUS[product.stockStatus].label}
              </p>
              {hasPrice && <p className="mt-0.5 font-display text-lg font-bold tabular-nums">{formatPrice(product.price)}</p>}
            </div>
            <Link
              href={`/products/${product.slug}`}
              className="press inline-flex h-11 items-center gap-2 rounded-lg bg-[var(--brand)] px-5 text-sm font-bold text-[var(--fg-on-brand)] transition-colors hover:bg-[var(--brand-hover)]"
            >
              دیدن و سفارش
              <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                <path d="m10 3-5 5 5 5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          </div>
        </div>
      </div>

      {/* کنترل‌ها */}
      <div className="mt-7 flex items-center justify-center gap-4">
        <NavButton label="قبلی" onClick={() => go(-1)} dir="prev" />
        <div className="flex items-center gap-2" role="tablist" aria-label={label}>
          {products.map((item, index) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={index === active}
              aria-label={item.name}
              onClick={() => setActive(index)}
              className={cn(
                "h-2 rounded-full transition-all duration-300",
                index === active ? "w-6 bg-[var(--brand)]" : "w-2 bg-[var(--fg-subtle)] hover:bg-[var(--fg-muted)]",
              )}
            />
          ))}
        </div>
        <NavButton label="بعدی" onClick={() => go(1)} dir="next" />
      </div>
    </div>
  );
}

function NavButton({ label, onClick, dir }: { label: string; onClick: () => void; dir: "prev" | "next" }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn(
        "press grid size-11 place-items-center rounded-full border transition-colors",
        dir === "next"
          ? "border-[var(--brand)] text-[var(--brand-text)] hover:bg-[var(--brand)] hover:text-[var(--fg-on-brand)]"
          : "border-[var(--border-default)] text-[var(--fg-secondary)] hover:border-[var(--brand)] hover:text-[var(--brand-text)]",
      )}
    >
      <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        {/* RTL: قبلی به راست، بعدی به چپ */}
        <path d={dir === "next" ? "m10 3-5 5 5 5" : "m6 3 5 5-5 5"} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
