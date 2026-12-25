"use client";

import Image from "next/image";
import Link from "next/link";
import * as React from "react";

import { Scramble } from "@/components/motion/scramble";
import { useSiteSettings } from "@/components/site/settings-provider";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { STOCK_STATUS } from "@/lib/constants";
import { cn, faSpec, faUnit, formatPrice, toFaDigits } from "@/lib/utils";
import { useCart } from "@/modules/cart/store";
import type { ProductCardData } from "@/modules/catalog/queries";

import { ProductPhoto, isIllustration } from "./product-photo";

const SHORT_STOCK: Record<ProductCardData["stockStatus"], string> = {
  IN_STOCK: "موجود",
  LOW_STOCK: "محدود",
  ORDER_ONLY: "سفارشی",
  OUT_OF_STOCK: "ناموجود",
  DISCONTINUED: "توقف تولید",
};

export function ProductCard({
  product,
  className,
  compact,
  rank,
  spotlight,
}: {
  product: ProductCardData;
  className?: string;
  compact?: boolean;
  /** رتبه در ویترین پرفروش‌ها؛ عدد توخالی مسی گوشهٔ قاب عکس */
  rank?: number;
  /** کارت اول ویترین: روی دسکتاپ قاب عکس همهٔ ارتفاع کارت را پر می‌کند */
  spotlight?: boolean;
}) {
  const add = useCart((s) => s.add);
  // اگر مدیر سبد استعلام را خاموش کند، دکمه افزودن هم باید برود
  const cartEnabled = useSiteSettings()?.features.cart ?? true;
  const { toast } = useToast();
  const stock = STOCK_STATUS[product.stockStatus];
  const hasPrice = product.priceMode === "PUBLIC" && product.price;
  const discount =
    hasPrice && product.comparePrice && product.comparePrice > product.price!
      ? Math.round(((product.comparePrice - product.price!) / product.comparePrice) * 100)
      : null;

  const [added, setAdded] = React.useState(false);
  const addedTimer = React.useRef(0);
  React.useEffect(() => () => window.clearTimeout(addedTimer.current), []);

  // عکس بی‌پس‌زمینه می‌تواند از قاب بیرون بزند؛ بقیه داخل قاب می‌مانند
  const popOut = !!product.imageUrl && product.imageBackdrop === "cut" && !isIllustration(product.imageUrl);

  function onAdd(event: React.MouseEvent) {
    event.preventDefault();
    setAdded(true);
    window.clearTimeout(addedTimer.current);
    addedTimer.current = window.setTimeout(() => setAdded(false), 1600);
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
    toast({
      title: "به سبد خرید اضافه شد",
      description: product.name,
      tone: "success",
    });
  }

  const [hovered, setHovered] = React.useState(0);

  function onPointerMove(event: React.PointerEvent<HTMLElement>) {
    const el = event.currentTarget;
    const r = el.getBoundingClientRect();
    const x = event.clientX - r.left;
    const y = event.clientY - r.top;
    el.style.setProperty("--mx", `${x}px`);
    el.style.setProperty("--my", `${y}px`);
    // جای نشانگر از −۰٫۵ تا ۰٫۵ — عکس بیشتر از کارت جابه‌جا می‌شود و عمق می‌سازد
    el.style.setProperty("--px", (x / r.width - 0.5).toFixed(3));
    el.style.setProperty("--py", (y / r.height - 0.5).toFixed(3));
    // کج‌شدن فقط با ماوس؛ روی لمسی کارت زیر انگشت نباید تکان بخورد
    if (event.pointerType === "mouse") {
      el.style.setProperty("--ry", `${((x / r.width - 0.5) * 12).toFixed(2)}deg`);
      el.style.setProperty("--rx", `${((0.5 - y / r.height) * 12).toFixed(2)}deg`);
    }
  }

  function onPointerLeave(event: React.PointerEvent<HTMLElement>) {
    const style = event.currentTarget.style;
    style.setProperty("--rx", "0deg");
    style.setProperty("--ry", "0deg");
    style.setProperty("--px", "0");
    style.setProperty("--py", "0");
  }

  return (
    <article
      onPointerMove={onPointerMove}
      onPointerEnter={() => setHovered((n) => n + 1)}
      onPointerLeave={onPointerLeave}
      data-pop={popOut || undefined}
      className={cn(
        // «Tilt Card» + «Spotlight Card» از 21st.dev: کارت کمی به سمت نشانگر
        // کج می‌شود و نور مسی دنبالش می‌آید. هر دو فقط با متغیر CSS.
        // pcard: بیرون‌زدن محصول، سایهٔ تماس، گوشه‌های نشانه‌گیر و کم‌رنگ‌شدن همسایه‌ها
        "pcard tilt-card spotlight group relative flex h-full flex-col rounded-lg border border-[var(--border-subtle)]",
        "bg-[var(--bg-elev-1)]",
        "transition-[transform,border-color,box-shadow,--spot-color] duration-200",
        "[transition-timing-function:var(--ease-out-expo)]",
        "hover:border-[var(--border-brand)] hover:shadow-[var(--shadow-lg)]",
        "has-[:focus-visible]:border-[var(--border-brand)] has-[:focus-visible]:shadow-[var(--shadow-lg)]",
        className,
      )}
    >
      {/* تصویر — قاب داخلی با فاصله از لبه، مثل برگهٔ نقشه */}
      <div className={cn("relative p-2 pb-0", spotlight && "lg:flex lg:flex-1 lg:flex-col")}>
        <Link
          href={`/products/${product.slug}`}
          className={cn(
            "pcard-frame relative block aspect-4/3 rounded-md",
            spotlight && "sm:aspect-[16/9] lg:aspect-auto lg:flex-1",
          )}
          tabIndex={-1}
          aria-hidden
        >
          {popOut ? (
            <>
              {/* قاب نقشه‌کشی جدا از عکس است تا محصول بتواند از لبهٔ بالایش بیرون بزند */}
              <span className="product-plate absolute inset-0 rounded-md" data-fit="alpha" />
              <span className="pcard-shadow" aria-hidden />
              <span className="pcard-product absolute inset-0">
                <Image
                  src={product.imageUrl!}
                  alt=""
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-contain"
                  style={{ padding: "13%" }}
                />
              </span>
            </>
          ) : (
            <span className="absolute inset-0 overflow-hidden rounded-md bg-[var(--bg-inset)]">
              {product.imageUrl ? (
                <ProductPhoto
                  src={product.imageUrl}
                  alt=""
                  backdrop={product.imageBackdrop}
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw"
                  imageClassName="transition-transform duration-[450ms] [transition-timing-function:var(--ease-out-expo)] group-hover:scale-[1.04] group-has-[:focus-visible]:scale-[1.04] motion-reduce:scale-100!"
                />
              ) : (
                <span className="absolute inset-0 grid place-items-center text-[var(--fg-subtle)]">
                  <svg viewBox="0 0 24 24" className="size-10" fill="none" stroke="currentColor" strokeWidth="1">
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path d="m6 16 4-4 3 3 2-2 3 3" />
                  </svg>
                </span>
              )}
            </span>
          )}

          {/* گوشه‌های نشانه‌گیر — با اشاره روی کارت به سمت محصول جمع می‌شوند */}
          <span className="pcard-corner" data-c="tl" aria-hidden />
          <span className="pcard-corner" data-c="tr" aria-hidden />
          <span className="pcard-corner" data-c="bl" aria-hidden />
          <span className="pcard-corner" data-c="br" aria-hidden />
        </Link>

        {/* وضعیت موجودی: یک نقطه و متن آرام، نه نشان پررنگ */}
        <span className="pointer-events-none absolute start-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-glass-strong)] px-1.5 py-0.5 text-xs sm:start-4 sm:top-4 sm:px-2 sm:py-1 sm:text-micro text-[var(--fg-secondary)] backdrop-blur-sm">
          <span
            className={cn(
              "size-1.5 rounded-full",
              product.stockStatus === "IN_STOCK" || product.stockStatus === "LOW_STOCK"
                ? "bg-[var(--ok)]"
                : "bg-[var(--fg-subtle)]",
            )}
            aria-hidden
          />
          {/* در کارت دو‌ستونی گوشی برچسب کامل روی عکس محصول می‌افتاد */}
          <span className="sm:hidden">{SHORT_STOCK[product.stockStatus]}</span>
          <span className="max-sm:hidden">{stock.label}</span>
        </span>

        <span className="pointer-events-none absolute end-4 top-4 hidden flex-col items-end gap-1.5 sm:flex">
          {product.isNew && (
            <Badge tone="brand" size="sm">
              جدید
            </Badge>
          )}
          {discount && (
            <Badge tone="signal" size="sm">
              {toFaDigits(discount)}٪ تخفیف
            </Badge>
          )}
        </span>

        {/* کد فنی روی لبهٔ پایین تصویر — مثل برچسب قفسهٔ انبار */}
        {rank !== undefined && (
          <span
            data-lit={spotlight || undefined}
            aria-label={`رتبهٔ ${toFaDigits(rank)} پرفروش‌ها`}
            className={cn(
              "pcard-rank pointer-events-none absolute bottom-2 start-4 font-display font-black leading-none",
              spotlight ? "text-6xl" : "text-4xl lg:text-5xl",
            )}
          >
            {toFaDigits(rank)}
          </span>
        )}

        {product.model && (
          <span
            className="absolute bottom-0 end-4 translate-y-1/2 rounded-sm border border-[var(--border-brand)] bg-[var(--bg-elev-1)] px-2 py-0.5 font-mono text-micro tracking-wider text-[var(--brand-text)]"
            title={product.model}
          >
            <Scramble text={product.model} trigger={hovered} />
          </span>
        )}
      </div>

      {/* محتوا */}
      <div className={cn("flex flex-1 flex-col p-3 pt-5 sm:p-4 sm:pt-6", !compact && "lg:p-5 lg:pt-6", spotlight && "lg:flex-none")}>
        {product.brandName && (
          <Link
            href={`/brands/${product.brandSlug}`}
            className="relative z-[2] mb-1 w-fit text-micro text-[var(--fg-subtle)] transition-colors hover:text-[var(--brand)]"
          >
            {product.brandName}
          </Link>
        )}

        <h3>
          <Link
            href={`/products/${product.slug}`}
            className="clamp-2 text-sm font-semibold leading-7 text-[var(--fg-primary)] transition-colors after:absolute after:inset-0 after:z-[1] group-hover:text-[var(--brand)] sm:text-base"
          >
            {product.name}
          </Link>
        </h3>

        {/* مشخصات کلیدی با خط‌چین راهنما، مثل جدول دیتاشیت */}
        {product.keySpecs.length > 0 && !compact && (
          <dl className="mt-3 space-y-1.5">
            {product.keySpecs.slice(0, 2).map((spec) => (
              <div key={spec.label} className="flex items-baseline gap-2 text-micro">
                <dt className="min-w-0 truncate text-[var(--fg-subtle)] sm:shrink-0">{spec.label}</dt>
                <span className="mb-1 min-w-1 flex-1 border-b sm:min-w-3 border-dotted border-[var(--border-default)]" aria-hidden />
                <dd className="max-w-[70%] shrink-0 truncate font-medium sm:max-w-none sm:shrink text-[var(--fg-secondary)]">
                  {faSpec(spec.value)}
                  {spec.unit && <span className="font-normal text-[var(--fg-subtle)]"> {faUnit(spec.unit)}</span>}
                </dd>
              </div>
            ))}
          </dl>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 pt-4 sm:pt-4">
          {hasPrice ? (
            <div className="min-w-0">
              {discount && (
                <span className="block text-micro text-[var(--fg-subtle)] line-through">
                  {formatPrice(product.comparePrice, { withUnit: false })}
                </span>
              )}
              <span className="font-display text-base font-bold text-[var(--fg-primary)] sm:text-lg">
                {formatPrice(product.price)}
              </span>
            </div>
          ) : (
            <Link
              href={`/products/${product.slug}`}
              className="relative z-[2] inline-flex min-h-10 min-w-0 items-center gap-1.5 whitespace-nowrap text-meta font-medium text-[var(--brand-text)] sm:text-sm"
            >
              <svg viewBox="0 0 20 20" className="size-3.5 max-sm:hidden" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <path d="M2.5 10s2.7-4.5 7.5-4.5 7.5 4.5 7.5 4.5-2.7 4.5-7.5 4.5S2.5 10 2.5 10Z" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="10" cy="10" r="2.2" />
              </svg>
              <span>
                مشاهده<span className="max-[379px]:hidden"> محصول</span>
              </span>
            </Link>
          )}

          {cartEnabled && (
            <button
              type="button"
              onClick={onAdd}
              aria-label={`افزودن ${product.name} به سبد خرید`}
              title="افزودن به سبد خرید"
              data-added={added || undefined}
              className="pcard-add press relative z-[2] grid size-10 shrink-0 place-items-center overflow-hidden rounded-md border border-[var(--border-default)] text-[var(--fg-secondary)] transition-[color,border-color] duration-200 hover:border-[var(--brand)] hover:text-[var(--fg-on-brand)] data-[added]:border-[var(--brand)] data-[added]:text-[var(--fg-on-brand)]"
            >
              <span className="pcard-add-fill" aria-hidden />
              <svg viewBox="0 0 20 20" className="pcard-add-plus relative size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
                <path d="M10 4v12M4 10h12" />
              </svg>
              <svg viewBox="0 0 20 20" className="pcard-add-check absolute size-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="m4.5 10.5 3.5 3.5 7.5-8" pathLength={1} />
              </svg>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
