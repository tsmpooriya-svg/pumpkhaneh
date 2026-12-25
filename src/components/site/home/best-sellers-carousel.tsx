"use client";

import Link from "next/link";
import * as React from "react";
import { pal } from "@/lib/palette";

import { useSiteSettings } from "@/components/site/settings-provider";
import { AmbientBackdrop } from "@/components/ui/ambient-backdrop";
import { useToast } from "@/components/ui/toast";
import { STOCK_STATUS } from "@/lib/constants";
import { cn, formatNumber, formatPrice, toFaDigits } from "@/lib/utils";
import { useCart } from "@/modules/cart/store";
import type { ProductCardData } from "@/modules/catalog/queries";

import { ProductPhoto } from "../product-photo";

/**
 * =============================================================================
 *  پرفروش‌ها — باکس معرفی مسی + ردیف کارت‌های اسکرولی
 * =============================================================================
 *  باکس بلند سمت راست تیتر بخش را نگه می‌دارد و کارت اول روی لبهٔ آن می‌نشیند؛
 *  روی گوشی باکس بالای ردیف است و کارت‌ها روی لبهٔ پایینش می‌افتند. اسکرول با
 *  scroll-snap خود مرورگر است، پس روی گوشی با انگشت هم کشیده می‌شود.
 *
 *  همهٔ چیزهایی که روی باکس و کارت‌ها نوشته می‌شود دادهٔ واقعی است (تعداد قطعه و
 *  گروه، موجودی، قیمت)؛ امتیاز، تخفیف یا شمارش معکوس ساختگی نداریم.
 * =============================================================================
 */
export function BestSellersCarousel({
  products,
  partCount,
  groupCount,
}: {
  products: ProductCardData[];
  /** تعداد کل کالاهای کاتالوگ */
  partCount: number;
  /** تعداد گروه‌های اصلی */
  groupCount: number;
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
      <PromoPanel partCount={partCount} groupCount={groupCount} />

      <div className="relative -mt-14 lg:ms-[16rem] lg:mt-0 lg:py-10">
        <ol
          ref={railRef}
          onScroll={readEdges}
          aria-label="پرفروش‌ترین‌ها"
          className={cn(
            "carousel-rail -mx-3 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-7 px-7 pb-8 pt-2 sm:-mx-6 sm:scroll-px-12 sm:px-12 lg:mx-0 lg:gap-5 lg:scroll-px-0 lg:px-0",
            // کارت‌هایی که رد شده‌اند روی باکس بریده نمی‌شوند، محو می‌شوند
            !edge.start && "lg:[mask-image:linear-gradient(to_left,transparent,#000_4rem)]",
          )}
        >
          {products.map((product, index) => (
            <li key={product.id} className="w-[min(17rem,76vw)] shrink-0 snap-start lg:w-[17rem]">
              <CarouselCard product={product} rank={index + 1} />
            </li>
          ))}
        </ol>

        <div className="absolute end-0 top-1/2 z-10 hidden -translate-y-1/2 flex-col gap-1 rounded-full border border-[var(--border-default)] bg-[var(--bg-elev-2)] p-1.5 shadow-[var(--shadow-lg)] lg:flex xl:-end-3">
          <RailButton label="بعدی" disabled={edge.end} onClick={() => step(1)} />
          <RailButton label="قبلی" disabled={edge.start} onClick={() => step(-1)} flip />
        </div>
      </div>
    </div>
  );
}

function PromoPanel({ partCount, groupCount }: { partCount: number; groupCount: number }) {
  return (
    <div className="relative isolate overflow-hidden rounded-[2rem] bg-[var(--promo-bg,#5a230d)] text-white shadow-[0_30px_70px_-30px_var(--promo-glow,#b4572b)] lg:absolute lg:inset-y-0 lg:start-0 lg:w-[20rem]">
      {/* همان شیدر هیرو در حالت «مس مذاب»، با پرده‌ای تیره تا متن سفید همیشه خوانا بماند */}
      <AmbientBackdrop contained variant="molten" veil={false} />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,rgb(var(--promo-veil,52_18_6)/0.42),rgb(var(--promo-veil,52_18_6)/0.2)_45%,rgb(var(--promo-veil,52_18_6)/0.5))]" />
      <svg viewBox="0 0 320 520" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 -z-10 size-full" fill="none" stroke="#fff" strokeOpacity=".16" aria-hidden>
        <circle cx="300" cy="130" r="170" />
        <circle cx="20" cy="470" r="210" />
        <path d="M-10 330C90 300 190 230 330 215" />
      </svg>

      {/* روی دسکتاپ ۴rem لبهٔ چپ زیر کارت اول است؛ متن در بخش دیدنی وسط می‌نشیند */}
      <div className="grid grid-cols-[1fr_auto] items-center gap-x-4 px-6 pb-20 pt-7 sm:px-10 lg:flex lg:h-full lg:flex-col lg:justify-center lg:gap-5 lg:py-8 lg:pe-[4.75rem] lg:ps-4 lg:text-center">
        <div>
          <p className="flex items-center gap-2 text-micro font-medium text-white/85 lg:justify-center">
            <span className="h-px w-5 bg-white/60" aria-hidden />
            محصولات منتخب
            <span className="h-px w-5 bg-white/60" aria-hidden />
          </p>
          <h2 className="mt-2 font-display font-extrabold leading-tight">
            <span className="block text-3xl text-white sm:text-4xl lg:text-[2.15rem]">پرفروش‌ترین</span>{" "}
            <span className="mt-2 inline-block rotate-2 rounded-xl bg-white px-4 py-1.5 text-xl text-[color:var(--promo-ink,#96431f)] shadow-[0_10px_24px_-10px_rgb(0_0_0/0.5)] sm:text-2xl">
              محصولات
            </span>
          </h2>
          <p className="mt-3 text-meta leading-6 text-white/85 lg:hidden">پرفروش‌ترین قطعه‌های پمپ و موتورخونه.</p>
        </div>

        <PromoImpeller className="w-28 sm:w-36 lg:w-40" />

        <dl className="hidden gap-2.5 lg:flex">
          <PromoStat value={partCount} label="قطعه" />
          <PromoStat value={groupCount} label="گروه" />
        </dl>

        <Link
          href="/products"
          className="group/all col-span-2 mt-4 inline-flex w-fit items-center gap-2 rounded-lg text-sm font-semibold text-white underline-offset-8 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white lg:mt-0 lg:self-center"
        >
          مشاهدهٔ همه محصولات
          <svg viewBox="0 0 16 16" className="size-4 transition-transform duration-300 group-hover/all:-translate-x-1" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M13 8H3M7 4 3 8l4 4" />
          </svg>
        </Link>
      </div>
    </div>
  );
}

function PromoStat({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col-reverse items-center gap-1">
      <dt className="text-micro text-white/85">{label}</dt>
      <dd className="grid h-11 min-w-14 place-items-center rounded-xl border border-white/25 bg-white/15 px-3 font-display text-lg font-extrabold">
        {toFaDigits(value)}
      </dd>
    </div>
  );
}

/** پروانهٔ پمپ روی سکو؛ آرام می‌چرخد و با «کاهش حرکت» می‌ایستد */
function PromoImpeller({ className }: { className?: string }) {
  const id = React.useId();
  return (
    <svg viewBox="0 0 160 160" className={className} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={pal("#fff1e6", "#eef5ff")} />
          <stop offset=".5" stopColor={pal("#f0ab7c", "#8fbdfa")} />
          <stop offset="1" stopColor={pal("#b4572b", "#2b6cc8")} />
        </linearGradient>
      </defs>
      <ellipse cx="80" cy="141" rx="66" ry="14" fill={pal("#4a1c0a", "#0a2450")} />
      <ellipse cx="80" cy="136" rx="66" ry="14" fill={pal("#7d3517", "#1b4f9e")} />
      <path d="M32 122v7c0 6 21 11 48 11s48-5 48-11v-7Z" fill={pal("#e2c9ba", "#c2d5ee")} />
      <ellipse cx="80" cy="122" rx="48" ry="11" fill="#fff" />
      <ellipse cx="80" cy="122" rx="30" ry="6" fill={pal("#5a230d", "#0f3670")} opacity=".22" />
      <g className="motion-safe:animate-[spin_24s_linear_infinite]" style={{ transformOrigin: "80px 64px" }}>
        <circle cx="80" cy="64" r="50" fill={pal("#6b2a10", "#11407f")} stroke={`url(#${id})`} strokeWidth="6" />
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <path key={angle} d="M80 52C92 44 97 30 91 18c16 5 25 16 27 29-10-4-20 0-28 10Z" fill={`url(#${id})`} transform={`rotate(${angle} 80 64)`} />
        ))}
        <circle cx="80" cy="64" r="14" fill={`url(#${id})`} />
        <circle cx="80" cy="64" r="5.5" fill={pal("#4a1c0a", "#0a2450")} />
      </g>
      <path d="M140 14l2.2 5.8 5.8 2.2-5.8 2.2-2.2 5.8-2.2-5.8-5.8-2.2 5.8-2.2ZM17 74l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4-4.4-1.6 4.4-1.6Z" fill="#fff" />
    </svg>
  );
}

function RailButton({ label, disabled, onClick, flip }: { label: string; disabled: boolean; onClick: () => void; flip?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="press grid size-11 place-items-center rounded-full bg-[var(--brand)] text-[var(--fg-on-brand)] transition-[color,background-color] duration-200 hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)] disabled:pointer-events-none disabled:bg-transparent disabled:text-[var(--fg-subtle)]"
    >
      <svg viewBox="0 0 16 16" className={cn("size-4", flip && "rotate-180")} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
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
  const discount =
    hasPrice && product.comparePrice && product.comparePrice > product.price!
      ? Math.round((1 - product.price! / product.comparePrice) * 100)
      : 0;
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
    toast({ title: "به سبد خرید اضافه شد", description: product.name, tone: "success" });
  }

  return (
    <article className="group relative flex h-full flex-col rounded-[1.6rem] border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] p-2 shadow-[0_18px_40px_-22px_rgb(0_0_0/0.7)] transition-[border-color,box-shadow,translate] duration-300 [transition-timing-function:var(--ease-out-expo)] hover:-translate-y-1 hover:border-[var(--border-brand)] has-[:focus-visible]:border-[var(--border-brand)]">
      <div className="relative aspect-square overflow-hidden rounded-[1.2rem] bg-[var(--bg-inset)]">
        {product.imageUrl && (
          <ProductPhoto
            src={product.imageUrl}
            alt=""
            backdrop={product.imageBackdrop}
            sizes="17rem"
            imageClassName="transition-transform duration-500 [transition-timing-function:var(--ease-out-expo)] group-hover:scale-[1.05] motion-reduce:scale-100!"
          />
        )}
        <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-[linear-gradient(to_top,color-mix(in_oklab,var(--brand)_34%,transparent),transparent)]" />

        <span className="pointer-events-none absolute start-2.5 top-2.5 rounded-lg bg-[var(--brand)] px-2.5 py-1 text-micro font-bold text-[var(--fg-on-brand)]">
          {discount > 0 ? `${toFaDigits(discount)}٪ تخفیف` : rank === 1 ? "پرفروش‌ترین" : `رتبهٔ ${toFaDigits(rank)}`}
        </span>

        {/* کل کارت پیوند است؛ این دایره فقط نشانهٔ «ببین» است */}
        <span aria-hidden className="pointer-events-none absolute end-2.5 top-2.5 grid size-10 place-items-center rounded-full bg-[var(--bg-elev-1)] text-[var(--fg-primary)] shadow-[var(--shadow-sm)] transition-colors group-hover:text-[var(--brand)]">
          <svg viewBox="0 0 20 20" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M2.5 10s2.7-4.5 7.5-4.5 7.5 4.5 7.5 4.5-2.7 4.5-7.5 4.5S2.5 10 2.5 10Z" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="10" cy="10" r="2.2" />
          </svg>
        </span>

        <span className="pointer-events-none absolute bottom-2.5 start-2.5 inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-elev-1)] px-2.5 py-1 text-micro font-semibold text-[var(--fg-primary)] shadow-[var(--shadow-sm)]">
          <span className={cn("size-2 rounded-full", inStock ? "bg-[var(--ok)]" : "bg-[var(--fg-subtle)]")} aria-hidden />
          {inStock ? "موجود" : STOCK_STATUS[product.stockStatus].label}
        </span>
      </div>

      <div className="flex flex-1 flex-col px-2 pb-1.5 pt-3">
        {subtitle && <p className="truncate text-micro text-[var(--fg-subtle)]">{subtitle}</p>}
        <h3>
          <Link
            href={`/products/${product.slug}`}
            className="clamp-2 text-[0.95rem] font-bold leading-7 text-[var(--fg-primary)] transition-colors after:absolute after:inset-0 after:z-[1] after:rounded-[1.6rem] focus-visible:outline-none group-hover:text-[var(--brand)]"
          >
            {product.name}
          </Link>
        </h3>

        <div className="mt-auto flex min-h-12 items-end justify-between gap-2 pt-2">
          <p className="min-w-0 pb-1">
            {hasPrice ? (
              <>
                <span className="font-display text-base font-extrabold text-[var(--fg-primary)]">{formatPrice(product.price)}</span>
                {discount > 0 && <s className="ms-2 whitespace-nowrap text-micro text-[var(--fg-subtle)]">{formatNumber(product.comparePrice)}</s>}
              </>
            ) : (
              <span className="text-meta font-medium text-[var(--fg-muted)]">قیمت بعد از سفارش</span>
            )}
          </p>
          {cartEnabled && (
            <button
              type="button"
              onClick={onAdd}
              aria-label={`افزودن ${product.name} به سبد خرید`}
              title="افزودن به سبد خرید"
              data-added={added || undefined}
              className="press relative z-[2] grid size-11 shrink-0 place-items-center rounded-xl border border-[var(--brand)] text-[var(--brand)] transition-[background-color,color] duration-200 hover:bg-[var(--brand)] hover:text-[var(--fg-on-brand)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)] data-[added]:bg-[var(--brand)] data-[added]:text-[var(--fg-on-brand)]"
            >
              <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d={added ? "m4.5 10.5 3.5 3.5 7.5-8" : "M4.5 7h11l.8 9.5H3.7zM7.2 9V6a2.8 2.8 0 0 1 5.6 0v3"} />
              </svg>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
