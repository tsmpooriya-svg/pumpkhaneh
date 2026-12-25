"use client";

import Link from "next/link";
import * as React from "react";

import { useSiteSettings } from "@/components/site/settings-provider";
import { useToast } from "@/components/ui/toast";
import { STOCK_STATUS } from "@/lib/constants";
import { cn, faSpec, faUnit, formatPrice, toFaDigits } from "@/lib/utils";
import { useCart } from "@/modules/cart/store";
import type { ProductCardData } from "@/modules/catalog/queries";

import { ProductPhoto } from "./product-photo";

/**
 * =============================================================================
 *  ویترین اشاره‌ای محصولات — فقط دسکتاپ (محصولات مشابه، صفحهٔ برند)
 * =============================================================================
 *  از «Product Hover Showcase» در 21st.dev
 *  (https://21st.dev/@wrapcoders/components/product-hover-showcase): بالای
 *  پنل عنوان درشت دوخطی، توضیح و قیمت درشت با دکمهٔ خرید؛ وسط عکس درشت کالا
 *  (ثابت، به خواست صاحب سایت) که بازتابش روی زمین پیداست، با نور هم‌رنگ پشتش؛ پایین ردیف
 *  بندانگشتی‌ها که با بردن ماوس کالای وسط را عوض می‌کنند، و پخش خودکار.
 *
 *  تفاوت‌ها: بی framer-motion (جابه‌جایی‌ها با کلید React و انیمیشن CSS)،
 *  راست‌به‌چپ، رنگ‌ها مسی، و دو طرف عکس برچسب‌های دیتاشیت (مشخصات کلیدی،
 *  کد کالا، شمارهٔ کالا) تا پنل پر از اطلاعات به‌درد بخور باشد.
 *  پخش خودکار فقط وقتی پنل دیده می‌شود و ماوس رویش نیست جلو می‌رود؛
 *  با «حرکت کمتر» خاموش است.
 * =============================================================================
 */

const INTERVAL = 4500;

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
  const [paused, setPaused] = React.useState(false);
  const [playing, setPlaying] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const thumbs = React.useRef<(HTMLButtonElement | null)[]>([]);

  // پخش خودکار فقط وقتی پنل در دید است و «حرکت کمتر» خاموش است
  React.useEffect(() => {
    const el = rootRef.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([entry]) => setPlaying(entry!.isIntersecting), { threshold: 0.45 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  React.useEffect(() => {
    if (!playing || paused || products.length < 2) return;
    const timer = window.setTimeout(() => setActive((i) => (i + 1) % products.length), INTERVAL);
    return () => window.clearTimeout(timer);
  }, [playing, paused, active, products.length]);

  const product = products[active] ?? products[0];
  if (!product) return null;

  function onKeyDown(event: React.KeyboardEvent, index: number) {
    // راست‌به‌چپ: چپ یعنی بعدی
    const delta = event.key === "ArrowLeft" ? 1 : event.key === "ArrowRight" ? -1 : 0;
    if (!delta) return;
    event.preventDefault();
    const next = (index + delta + products.length) % products.length;
    setActive(next);
    thumbs.current[next]?.focus();
  }

  const autoRunning = playing && !paused;

  return (
    <div
      ref={rootRef}
      role="region"
      aria-label={`ویترین ${label}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className={cn(
        "relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] shadow-[var(--shadow-lg)]",
        className,
      )}
    >
      <div aria-hidden className="showcase-glow pointer-events-none absolute -top-40 left-1/2 size-[42rem] -translate-x-1/2 rounded-full" />
      <div aria-hidden className="showcase-glow pointer-events-none absolute -bottom-56 left-1/2 h-80 w-[60rem] -translate-x-1/2 rounded-full opacity-40" />

      <ShowcaseHeader product={product} />

      {/* صحنهٔ وسط: برچسب‌های دیتاشیت، عکس درشت، شمارنده */}
      <div className="relative z-10 grid grid-cols-[1fr_minmax(0,24rem)_1fr] items-center gap-6 px-6">
        <SpecCallouts key={`${product.id}-specs`} product={product} />

        <div className="relative h-[230px] xl:h-[260px]">
          <span aria-hidden className="absolute bottom-3 left-1/2 h-8 w-2/3 -translate-x-1/2 rounded-full bg-black/55 blur-xl" />
          <div key={product.id} className="showcase-stage absolute inset-0 pb-5">
            <div className="relative h-full overflow-hidden rounded-2xl shadow-[0_30px_60px_-20px_rgb(0_0_0/0.75)]">
              {product.imageUrl && (
                <ProductPhoto src={product.imageUrl} alt={product.name} backdrop={product.imageBackdrop} sizes="480px" />
              )}
                          </div>
          </div>
          {product.imageUrl && (
            <div aria-hidden className="showcase-reflection pointer-events-none absolute inset-x-8 -bottom-6 h-10 overflow-hidden rounded-2xl opacity-30 blur-[1.5px]">
              <div key={`${product.id}-ref`} className="showcase-stage relative h-[340px] -scale-y-100 xl:h-[380px]">
                <ProductPhoto src={product.imageUrl} alt="" backdrop={product.imageBackdrop} sizes="480px" />
              </div>
            </div>
          )}
        </div>

        <div key={`${product.id}-side`} className="showcase-swap flex flex-col items-end gap-5 text-end">
          <div className="font-display leading-none">
            <span className="showcase-index text-5xl font-black xl:text-6xl">{toFaDigits(String(active + 1).padStart(2, "0"))}</span>
            <span className="ms-2 text-sm font-medium text-[var(--fg-subtle)]">از {toFaDigits(String(products.length).padStart(2, "0"))}</span>
          </div>
          {product.sku && (
            <div>
              <p className="text-micro text-[var(--fg-subtle)]">کد کالا</p>
              <p className="mt-1 font-mono text-sm tracking-wider text-[var(--fg-secondary)]" dir="ltr">
                {product.sku}
              </p>
            </div>
          )}
          <Link
            href={`/products?category=${product.categorySlug}`}
            className="text-micro text-[var(--fg-muted)] underline-offset-4 transition-colors hover:text-[var(--brand)] hover:underline"
          >
            همهٔ {product.categoryName}
          </Link>
        </div>
      </div>

      {/* بندانگشتی‌ها */}
      {/* toolbar نه tablist: هر کارت کنار دکمهٔ انتخاب، پیوند «مشاهده» هم دارد که فرزند مجاز tablist نیست */}
      <div role="toolbar" aria-label={label} className="relative z-10 grid grid-cols-6 gap-3 px-5 pb-5 pt-6">
        {products.map((item, index) => {
          const selected = index === active;
          const inStock = item.stockStatus === "IN_STOCK" || item.stockStatus === "LOW_STOCK";
          return (
            <div
              key={item.id}
              className={cn(
                "relative flex flex-col overflow-hidden rounded-xl border transition-[background-color,border-color,translate,box-shadow] duration-200",
                selected
                  ? "z-20 -translate-y-3 border-[var(--border-brand)] bg-[var(--bg-elev-3)] shadow-[var(--shadow-lg)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-elev-1)] hover:bg-[var(--bg-elev-3)]",
              )}
              onMouseEnter={() => setActive(index)}
            >
              {selected && (
                <span aria-hidden className="absolute inset-x-0 top-0 z-[1] h-0.5 bg-[var(--border-subtle)]">
                  <span
                    key={`${active}-${autoRunning}`}
                    className="showcase-progress block h-full bg-[var(--brand)]"
                    data-run={autoRunning || undefined}
                    style={{ "--interval": `${INTERVAL}ms` } as React.CSSProperties}
                  />
                </span>
              )}
              <button
                ref={(el) => {
                  thumbs.current[index] = el;
                }}
                type="button"
                aria-pressed={selected}
                tabIndex={selected ? 0 : -1}
                onFocus={() => setActive(index)}
                onClick={() => setActive(index)}
                onKeyDown={(e) => onKeyDown(e, index)}
                className="flex flex-1 flex-col items-stretch rounded-t-xl p-2 pb-0 text-start outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--brand)]"
              >
                <span className="relative block aspect-[16/10] overflow-hidden rounded-md bg-[var(--bg-inset)]">
                  {item.imageUrl && <ProductPhoto src={item.imageUrl} alt="" backdrop={item.imageBackdrop} sizes="160px" />}
                </span>
                {/* خط برند همیشه جا دارد تا دکمه‌های «مشاهده» هم‌تراز بمانند */}
                <span className="mt-2 min-h-[1lh] truncate text-micro text-[var(--fg-subtle)]">{item.brandName}</span>
                <span className={cn("truncate text-micro font-semibold", selected ? "text-[var(--fg-primary)]" : "text-[var(--fg-secondary)]")}>
                  {item.name}
                </span>
                {/* قیمت سمت راست کارت، نقطهٔ موجودی سمت چپ */}
                <span className="mt-1 flex items-center justify-between gap-2 text-micro">
                  <span className={cn("truncate font-semibold", selected ? "text-[var(--brand-text)]" : "text-[var(--fg-secondary)]")}>
                    {item.priceMode === "PUBLIC" && item.price ? (
                      formatPrice(item.price)
                    ) : (
                      <span className="inline-flex items-center gap-1">
                        <svg viewBox="0 0 20 20" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                          <path d="M2.5 10s2.7-4.5 7.5-4.5 7.5 4.5 7.5 4.5-2.7 4.5-7.5 4.5S2.5 10 2.5 10Z" strokeLinecap="round" strokeLinejoin="round" />
                          <circle cx="10" cy="10" r="2.2" />
                        </svg>
                        مشاهده محصول
                      </span>
                    )}
                  </span>
                  <span
                    className={cn("size-1.5 shrink-0 rounded-full", inStock ? "bg-[var(--ok)]" : "bg-[var(--fg-subtle)]")}
                    title={STOCK_STATUS[item.stockStatus].label}
                    aria-hidden
                  />
                </span>
              </button>
              <div className="p-2 pt-2.5">
                <Link
                  href={`/products/${item.slug}`}
                  aria-label={`مشاهدهٔ ${item.name}`}
                  className={cn(
                    "press flex h-8 w-full items-center justify-center gap-1.5 rounded-md border text-micro font-semibold transition-colors",
                    selected
                      ? "border-[var(--brand)] bg-[var(--brand)] text-[var(--fg-on-brand)] hover:bg-[var(--brand-hover)]"
                      : "border-[var(--border-default)] text-[var(--fg-secondary)] hover:border-[var(--brand)] hover:text-[var(--brand-text)]",
                  )}
                >
                  مشاهده
                  <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden>
                    <path d="M10 3 5 8l5 5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ShowcaseHeader({ product }: { product: ProductCardData }) {
  const add = useCart((s) => s.add);
  const cartEnabled = useSiteSettings()?.features.cart ?? true;
  const { toast } = useToast();
  const hasPrice = product.priceMode === "PUBLIC" && product.price;
  const inStock = product.stockStatus === "IN_STOCK" || product.stockStatus === "LOW_STOCK";
  // اسم دوخطی مثل نسخهٔ اصلی: خط دوم مدل است؛ اگر مدل توی اسم آمده، از اسم برداشته می‌شود
  const title = product.model ? product.name.replace(product.model, "").replace(/\s*مدل\s*$/, "").trim() || product.name : product.name;

  function onAdd() {
    add({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      sku: product.sku,
      imageUrl: product.imageUrl,
      unit: product.unit,
      unitPrice: product.price,
      priceMode: product.priceMode,
    });
    toast({ title: "به سبد خرید اضافه شد", description: product.name, tone: "success" });
  }

  return (
    <div className="relative z-10 flex items-start justify-between gap-8 px-6 pb-3 pt-6">
      <div key={`${product.id}-text`} className="showcase-swap min-w-0 max-w-2xl">
        <div className="flex flex-wrap items-center gap-2 text-micro">
          <span className="font-medium tracking-wide text-[var(--fg-subtle)]">{product.categoryName}</span>
          {product.brandName && (
            <Link
              href={`/brands/${product.brandSlug}`}
              className="rounded-full border border-[var(--border-brand)] bg-[var(--brand-soft)] px-2.5 py-0.5 font-semibold text-[var(--brand-text)] transition-colors hover:bg-[var(--brand)] hover:text-[var(--fg-on-brand)]"
            >
              {product.brandName}
            </Link>
          )}
          {product.isNew && (
            <span className="rounded-full bg-[var(--bg-elev-3)] px-2.5 py-0.5 font-semibold text-[var(--fg-secondary)]">جدید</span>
          )}
        </div>
        <h3 className="mt-3 font-display leading-[1.2]">
          <span className="block text-2xl font-black xl:text-3xl">{title}</span>
          {product.model && (
            <span className="mt-1 block font-mono text-lg font-medium tracking-wide text-[var(--brand-text)] xl:text-xl">
              <span dir="ltr">{product.model}</span>
            </span>
          )}
        </h3>
        {product.shortDescription && (
          <p className="mt-3 max-w-xl clamp-2 text-meta leading-7 text-[var(--fg-muted)]">{product.shortDescription}</p>
        )}
      </div>

      <div className="flex shrink-0 flex-col items-end gap-4 pt-1">
        <div key={`${product.id}-price`} className="showcase-swap text-end">
          <p className="text-micro text-[var(--fg-subtle)]">{hasPrice ? "قیمت" : "قیمت روز"}</p>
          <p className={cn("mt-1 font-display font-light tabular-nums", hasPrice ? "text-2xl xl:text-3xl" : "text-lg xl:text-xl")}>
            {hasPrice ? (
              formatPrice(product.price)
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                  <path d="M2.5 10s2.7-4.5 7.5-4.5 7.5 4.5 7.5 4.5-2.7 4.5-7.5 4.5S2.5 10 2.5 10Z" strokeLinecap="round" strokeLinejoin="round" />
                  <circle cx="10" cy="10" r="2.2" />
                </svg>
                مشاهده محصول
              </span>
            )}
          </p>
          <p className="mt-2 inline-flex items-center gap-1.5 text-micro text-[var(--fg-secondary)]">
            <span className={cn("size-1.5 rounded-full", inStock ? "bg-[var(--ok)]" : "bg-[var(--fg-subtle)]")} aria-hidden />
            {STOCK_STATUS[product.stockStatus].label}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {cartEnabled && (
            <button
              type="button"
              onClick={onAdd}
              aria-label={`افزودن ${product.name} به سبد خرید`}
              title="افزودن به سبد خرید"
              className="press grid size-11 place-items-center rounded-md border border-[var(--border-default)] text-[var(--fg-secondary)] transition-colors hover:border-[var(--brand)] hover:text-[var(--brand-text)]"
            >
              <svg viewBox="0 0 20 20" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
                <path d="M10 4v12M4 10h12" />
              </svg>
            </button>
          )}
          <Link
            href={`/products/${product.slug}`}
            className="press group/cta inline-flex h-11 items-center gap-2 rounded-md bg-[var(--brand)] px-6 text-sm font-bold text-[var(--fg-on-brand)] transition-[background-color,box-shadow] duration-300 hover:bg-[var(--brand-hover)] hover:shadow-[var(--shadow-brand)]"
          >
            دیدن و سفارش
            <svg viewBox="0 0 16 16" className="size-3.5 transition-transform duration-200 group-hover/cta:-translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <path d="M10 3 5 8l5 5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        </div>
      </div>
    </div>
  );
}

/** برچسب‌های دیتاشیت سمت راست عکس، هر کدام با یک خط راهنما به سمت کالا */
function SpecCallouts({ product }: { product: ProductCardData }) {
  const rows = product.keySpecs.length
    ? product.keySpecs
    : [{ label: "دسته", value: product.categoryName, unit: null }];
  return (
    // فهرست به‌جای dl: هر برچسب در جعبهٔ خودش است و dt/dd درون div تودرتو در HTML مجاز نیست
    <div role="list" className="flex flex-col gap-2.5">
      {rows.map((spec, index) => (
        <div
          key={spec.label}
          role="listitem"
          className="showcase-callout relative flex items-center gap-3"
          style={{ animationDelay: `${80 + index * 70}ms` }}
        >
          <div className="min-w-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-glass-strong)] px-3 py-1.5 backdrop-blur-sm">
            <div className="text-micro text-[var(--fg-subtle)]">{spec.label}</div>
            <div className="mt-0.5 truncate font-display text-base font-bold text-[var(--fg-primary)]">
              {faSpec(spec.value)}
              {spec.unit && <span className="ms-1 text-micro font-normal text-[var(--fg-muted)]">{faUnit(spec.unit)}</span>}
            </div>
          </div>
          <span aria-hidden className="h-px min-w-6 flex-1 bg-gradient-to-l from-[var(--border-brand)] to-transparent" />
          <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-[var(--brand)] shadow-[0_0_0_4px_var(--brand-soft)]" />
        </div>
      ))}
    </div>
  );
}
