"use client";

import Link from "next/link";
import * as React from "react";

import { useSiteSettings } from "@/components/site/settings-provider";
import { useToast } from "@/components/ui/toast";
import { STOCK_STATUS } from "@/lib/constants";
import { cn, formatPrice, toFaDigits } from "@/lib/utils";
import { useCart } from "@/modules/cart/store";
import type { ProductCardData } from "@/modules/catalog/queries";

import { ProductPhoto } from "../product-photo";

/**
 * =============================================================================
 *  پرفروش‌ها — ردیف کارت‌های اسکرولی
 * =============================================================================
 *  از «Carousel Cards» در 21st.dev (Kokonut UI،
 *  https://21st.dev/@kokonutd/components/carousel-cards): ردیف افقی کارت با
 *  عکس، نشان بالای عکس، دکمهٔ گرد گوشه و ردیف پایینی وضعیت/قیمت، با دو دکمهٔ
 *  قبلی/بعدی بالای ردیف.
 *
 *  تفاوت‌ها: راست‌به‌چپ؛ به‌جای قلب، دکمهٔ «افزودن به سبد استعلام»؛ به‌جای
 *  امتیاز ستاره‌ای، وضعیت موجودی؛ نشان بالای عکس رتبهٔ پرفروشی است. اسکرول با
 *  scroll-snap خود مرورگر است، پس روی گوشی با انگشت هم کشیده می‌شود.
 * =============================================================================
 */
export function BestSellersCarousel({
  products,
  heading,
  action,
}: {
  products: ProductCardData[];
  /** تیتر بخش؛ هم‌ردیف دکمه‌های قبلی/بعدی می‌نشیند تا فضای خالی بالای ردیف نماند */
  heading?: React.ReactNode;
  action?: { label: string; href: string };
}) {
  const railRef = React.useRef<HTMLOListElement>(null);
  const [edge, setEdge] = React.useState({ start: true, end: false });

  const readEdges = React.useCallback(() => {
    const rail = railRef.current;
    if (!rail) return;
    // در راست‌به‌چپ scrollLeft از صفر به منفی می‌رود
    const travelled = Math.abs(rail.scrollLeft);
    const max = rail.scrollWidth - rail.clientWidth;
    setEdge({ start: travelled < 4, end: travelled > max - 4 });
  }, []);

  React.useEffect(() => {
    readEdges();
    const rail = railRef.current;
    if (!rail) return;
    const observer = new ResizeObserver(readEdges);
    observer.observe(rail);
    return () => observer.disconnect();
  }, [readEdges]);

  function step(direction: 1 | -1) {
    const rail = railRef.current;
    if (!rail) return;
    const card = rail.firstElementChild as HTMLElement | null;
    const gap = parseFloat(getComputedStyle(rail).columnGap) || 16;
    const width = card ? card.offsetWidth + gap : rail.clientWidth * 0.8;
    // «بعدی» در راست‌به‌چپ یعنی رفتن به چپ
    rail.scrollBy({ left: -direction * width, behavior: "smooth" });
  }

  return (
    <div className="relative">
      <div className="mb-5 flex flex-col gap-4 sm:mb-6 sm:flex-row sm:items-end sm:justify-between">
        {heading}
        <div className="flex shrink-0 items-center gap-2">
          {action && (
            <Link
              href={action.href}
              className="group me-1 inline-flex h-9 items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-glass-strong)] px-4 text-meta font-medium text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-brand)] hover:text-[var(--brand-text)]"
            >
              {action.label}
              <svg viewBox="0 0 16 16" className="size-3 transition-transform duration-300 group-hover:-translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                <path d="M10 3 5 8l5 5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          )}
          <RailButton label="قبلی" disabled={edge.start} onClick={() => step(-1)} flip />
          <RailButton label="بعدی" disabled={edge.end} onClick={() => step(1)} />
        </div>
      </div>

      <RailStats products={products} />

      <ol
        ref={railRef}
        onScroll={readEdges}
        aria-label="پرفروش‌ترین‌ها"
        className="carousel-rail -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 pb-2 pt-1 sm:-mx-0 sm:scroll-px-0 sm:px-0"
      >
        {products.map((product, index) => (
          <li
            key={product.id}
            className="w-[78%] shrink-0 snap-start sm:w-[calc((100%-1rem)/2)] md:w-[calc((100%-2rem)/3)] lg:w-[calc((100%-4rem)/5)]"
          >
            <CarouselCard product={product} rank={index + 1} />
          </li>
        ))}
      </ol>
    </div>
  );
}

/** یک ردیف آمار کوتاه از همین داده‌ها، تا بالای کارت‌ها خالی و خشک نباشد */
function RailStats({ products }: { products: ProductCardData[] }) {
  const categories = new Set(products.map((p) => p.categorySlug)).size;
  const brands = new Set(products.map((p) => p.brandSlug).filter(Boolean)).size;
  const inStock = products.filter((p) => p.stockStatus === "IN_STOCK" || p.stockStatus === "LOW_STOCK").length;
  const stats = [
    { value: products.length, label: "قطعه‌ی پرفروش" },
    { value: categories, label: "دسته" },
    ...(brands > 0 ? [{ value: brands, label: "برند" }] : []),
    { value: inStock, label: "تا آماده‌ی ارسال", dot: true },
  ];
  return (
    <ul className="carousel-rail -mx-5 mb-5 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:mb-6 sm:flex-wrap sm:px-0">
      {stats.map((stat) => (
        <li
          key={stat.label}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-glass-strong)] px-3 py-1 text-micro text-[var(--fg-muted)]"
        >
          {stat.dot && <span className="size-1.5 rounded-full bg-[var(--ok)]" aria-hidden />}
          <span className="font-display text-sm font-bold text-[var(--fg-primary)]">{toFaDigits(stat.value)}</span>
          {stat.label}
        </li>
      ))}
    </ul>
  );
}

function RailButton({
  label,
  disabled,
  onClick,
  flip,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  flip?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="press grid size-9 place-items-center rounded-full border border-[var(--border-default)] bg-[var(--bg-elev-1)] text-[var(--fg-secondary)] transition-[color,border-color,opacity] duration-200 hover:border-[var(--brand)] hover:text-[var(--brand-text)] disabled:pointer-events-none disabled:opacity-35"
    >
      <svg viewBox="0 0 16 16" className={cn("size-3.5", flip && "rotate-180")} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        <path d="M10 3 5 8l5 5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

function CarouselCard({ product, rank }: { product: ProductCardData; rank: number }) {
  const add = useCart((s) => s.add);
  const cartEnabled = useSiteSettings()?.features.cart ?? true;
  const { toast } = useToast();
  const [added, setAdded] = React.useState(false);
  const timer = React.useRef(0);
  React.useEffect(() => () => window.clearTimeout(timer.current), []);

  const inStock = product.stockStatus === "IN_STOCK" || product.stockStatus === "LOW_STOCK";
  const hasPrice = product.priceMode === "PUBLIC" && product.price;
  const subtitle = [product.brandName, product.categoryName].filter(Boolean).join(" · ");

  function onAdd(event: React.MouseEvent) {
    event.preventDefault();
    setAdded(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setAdded(false), 1600);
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
    toast({ title: "به سبد استعلام اضافه شد", description: product.name, tone: "success" });
  }

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] transition-[border-color,box-shadow,translate] duration-300 [transition-timing-function:var(--ease-out-expo)] hover:-translate-y-1 hover:border-[var(--border-brand)] hover:shadow-[var(--shadow-lg)] has-[:focus-visible]:border-[var(--border-brand)]">
      <div className="relative aspect-4/3 overflow-hidden bg-[var(--bg-inset)]">
        {product.imageUrl && (
          <ProductPhoto
            src={product.imageUrl}
            alt=""
            backdrop={product.imageBackdrop}
            sizes="(max-width: 640px) 80vw, (max-width: 1024px) 33vw, 20vw"
            imageClassName="transition-transform duration-500 [transition-timing-function:var(--ease-out-expo)] group-hover:scale-[1.05] motion-reduce:scale-100!"
          />
        )}

        <span
          data-lit={rank <= 3 || undefined}
          className="carousel-rank pointer-events-none absolute start-2.5 top-2.5 rounded-full px-2.5 py-1 text-micro font-bold"
        >
          {rank === 1 ? "پرفروش‌ترین" : `رتبهٔ ${toFaDigits(rank)}`}
        </span>

        {cartEnabled && (
          <button
            type="button"
            onClick={onAdd}
            aria-label={`افزودن ${product.name} به سبد استعلام`}
            title="افزودن به سبد استعلام"
            data-added={added || undefined}
            className="press absolute end-2.5 top-2.5 z-[2] grid size-9 place-items-center rounded-full bg-[var(--bg-glass-strong)] text-[var(--fg-primary)] backdrop-blur-sm transition-[background-color,color] duration-200 hover:bg-[var(--brand)] hover:text-[var(--fg-on-brand)] data-[added]:bg-[var(--brand)] data-[added]:text-[var(--fg-on-brand)]"
          >
            {added ? (
              <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="m4.5 10.5 3.5 3.5 7.5-8" />
              </svg>
            ) : (
              <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
                <path d="M10 4v12M4 10h12" />
              </svg>
            )}
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-0 p-3.5">
        <h3>
          <Link
            href={`/products/${product.slug}`}
            className="clamp-2 text-sm font-semibold leading-7 text-[var(--fg-primary)] transition-colors after:absolute after:inset-0 after:z-[1] group-hover:text-[var(--brand)]"
          >
            {product.name}
          </Link>
        </h3>
        {subtitle && <p className="mt-0.5 truncate text-micro text-[var(--fg-subtle)]">{subtitle}</p>}
        {product.model && (
          <p className="mt-0.5 truncate font-mono text-micro tracking-wider text-[var(--fg-muted)]">
            <span dir="ltr">{product.model}</span>
          </p>
        )}

        {product.keySpecs.length > 0 && (
          <dl className="mt-2.5 space-y-1">
            {product.keySpecs.slice(0, 2).map((spec) => (
              <div key={spec.label} className="flex items-baseline gap-2 text-micro">
                <dt className="shrink-0 text-[var(--fg-subtle)]">{spec.label}</dt>
                <span className="mb-1 min-w-3 flex-1 border-b border-dotted border-[var(--border-default)]" aria-hidden />
                <dd className="truncate font-medium text-[var(--fg-secondary)]">
                  {spec.value}
                  {spec.unit && <span className="font-normal text-[var(--fg-subtle)]"> {spec.unit}</span>}
                </dd>
              </div>
            ))}
          </dl>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3 text-micro">
          <span className="inline-flex items-center gap-1.5 text-[var(--fg-secondary)]">
            <span className={cn("size-1.5 rounded-full", inStock ? "bg-[var(--ok)]" : "bg-[var(--fg-subtle)]")} aria-hidden />
            {STOCK_STATUS[product.stockStatus].label}
          </span>
          {hasPrice ? (
            <span className="font-display text-sm font-bold text-[var(--fg-primary)]">{formatPrice(product.price)}</span>
          ) : (
            <span className="font-medium text-[var(--brand-text)]">استعلام قیمت</span>
          )}
        </div>
      </div>
    </article>
  );
}
