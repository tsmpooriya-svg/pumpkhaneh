"use client";

import Link from "next/link";
import * as React from "react";

import { ProductPhoto, ProductThumb } from "@/components/site/product-photo";
import { cn, toFaDigits } from "@/lib/utils";
import type { PumpShowcaseType } from "@/modules/catalog/queries";

/**
 * =============================================================================
 *  ویترین انواع پمپ — صفحهٔ اصلی
 * =============================================================================
 *  برگرفته از «Squeeze Carousel» در 21st.dev (yura): یک پنل پهن برای نوع
 *  انتخاب‌شده و بقیه به ستون‌های باریک فشرده می‌شوند. باز کردن یک ستون پهنش
 *  می‌کند و ردیف را جلو می‌برد؛ متن و نمونه‌های زیرش هم‌زمان عوض می‌شوند.
 *
 *  تفاوت‌ها با نسخهٔ اصلی:
 *    • راست‌به‌چپ — پنل باز سمت راست است. خودِ نوار آینه می‌شود و محتوای هر
 *      کارت دوباره برمی‌گردد، تا منطق جابه‌جایی نسخهٔ اصلی دست‌نخورده بماند.
 *      کلیدهای جهت هم برعکس شده‌اند: چپ یعنی بعدی.
 *    • عکس‌ها عکس واقعی محصول‌اند و روی همان قاب نقشه‌کشی سایت می‌نشینند.
 *    • پخش خودکار فقط وقتی بخش دیده می‌شود جلو می‌رود و یک خط مسی پیشرفتش
 *      را نشان می‌دهد؛ با اشاره، فوکوس یا «حرکت کمتر» می‌ایستد.
 *    • عرض پنل باز سقف دارد تا روی موبایل هم ستون‌ها جا شوند.
 * =============================================================================
 */

/* ------------------------------- هندسه ---------------------------------- */

/** سهم هر ستون از فضای باقی‌مانده (ستون ۰ = پنل باز) */
const SHARES = [-0.06, 0.61, 0.3, 0.15];
/** ستون زیر نشانگر کمی پهن‌تر می‌شود… */
const STRETCHED = [0, 0.71, 0.4, 0.25];
/** …و بقیه کمی جا می‌دهند */
const SQUEEZED = [-0.12, 0.59, 0.28, 0.13];

const DURATION = 900;
const INTERVAL = 6500;

type Card = { key: number; slide: number };

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** اعداد اعشاری فارسی: ۰٫۵ */
const faNum = (n: number) => toFaDigits(String(n).replace(".", "٫"));

function useReducedMotion() {
  const [reduced, setReduced] = React.useState(false);
  React.useEffect(() => {
    const q = window.matchMedia("(prefers-reduced-motion: reduce)");
    const read = () => setReduced(q.matches);
    read();
    q.addEventListener("change", read);
    return () => q.removeEventListener("change", read);
  }, []);
  return reduced;
}

/* ------------------------------ کامپوننت -------------------------------- */

export function PumpShowcase({ types }: { types: PumpShowcaseType[] }) {
  const count = types.length;
  const wrap = React.useCallback((i: number) => ((i % count) + count) % count, [count]);

  const slats = clamp(count - 4, 1, 3);
  const visible = 4 + slats;

  const reduced = useReducedMotion();
  const ms = reduced ? 0 : DURATION;
  const ids = React.useId();
  const root = React.useRef<HTMLDivElement>(null);

  /* --- نوار ----------------------------------------------------------- */

  // کلیدهای اولیه همان جایگاه‌اند؛ کارت‌های بعدی از «visible» به بعد شماره می‌گیرند
  const seed = React.useRef(visible);
  const [cards, setCards] = React.useState<Card[]>(() =>
    Array.from({ length: visible }, (_, p) => ({ key: p, slide: wrap(p) })),
  );
  const [column, setColumn] = React.useState(0);
  const columnRef = React.useRef(0);
  const forward = React.useRef(true);
  const [slid, setSlid] = React.useState(0);
  const [still, setStill] = React.useState(false);
  const [hover, setHover] = React.useState(-1);
  const timers = React.useRef<number[]>([]);

  const open = cards[-column]?.slide ?? 0;

  // ردیف نام‌ها (گوشی): نام نوع باز همیشه وسط دید می‌ماند. فقط خود ردیف اسکرول
  // می‌شود؛ scrollIntoView صفحه را هم جابه‌جا می‌کرد.
  const railRef = React.useRef<HTMLElement>(null);
  React.useEffect(() => {
    const rail = railRef.current;
    const chip = rail?.children[open] as HTMLElement | undefined;
    if (!rail || !chip || rail.scrollWidth <= rail.clientWidth) return;
    const r = rail.getBoundingClientRect();
    const c = chip.getBoundingClientRect();
    rail.scrollBy({ left: c.left + c.width / 2 - (r.left + r.width / 2), behavior: "smooth" });
  }, [open]);

  React.useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // بعد از هر حرکت، نوار به کارت‌های دیده‌شده کوتاه می‌شود — همان تصویر، بی‌حرکت
  const settle = React.useCallback(() => {
    setCards((strip) => (forward.current ? strip.slice(-visible) : strip.slice(0, visible)));
    columnRef.current = 0;
    setColumn(0);
    setSlid(0);
    setStill(true);
  }, [visible]);

  React.useLayoutEffect(() => {
    if (!still) return;
    const id = requestAnimationFrame(() => setStill(false));
    return () => cancelAnimationFrame(id);
  }, [still]);

  const step = React.useCallback(
    (by: number) => {
      if (count < 2 || by === 0) return;
      timers.current.forEach(clearTimeout);
      timers.current = [];
      forward.current = by > 0;

      if (by > 0) {
        setCards((strip) => [
          ...strip,
          ...Array.from({ length: by }, (_, k) => ({
            key: seed.current++,
            slide: wrap(strip[strip.length - 1]!.slide + 1 + k),
          })),
        ]);
        columnRef.current -= by;
        setColumn(columnRef.current);
        setSlid((s) => s - by);
      } else {
        setCards((strip) => [
          ...Array.from({ length: -by }, (_, k) => ({
            key: seed.current++,
            slide: wrap(strip[0]!.slide - (-by - k)),
          })),
          ...strip,
        ]);
        // کارت تازه اول به شکل ستون باریک و بیرون از دید می‌نشیند (بی‌انیمیشن)،
        // بعد با همان انیمیشن جلو رفتن باز می‌شود. قبلاً یک‌باره تمام‌عرض ظاهر
        // می‌شد و بقیهٔ کارت‌ها جا می‌پریدند.
        columnRef.current += by;
        setColumn(columnRef.current);
        setSlid((s) => s + by);
        setStill(true);
        timers.current.push(
          window.setTimeout(() =>
            requestAnimationFrame(() =>
              requestAnimationFrame(() => {
                columnRef.current = 0;
                setColumn(0);
                setSlid(0);
              }),
            ),
          ),
        );
      }
      timers.current.push(window.setTimeout(settle, ms + 20));
    },
    [count, ms, settle, wrap],
  );

  const go = (to: number) => {
    if (to === open) return;
    const ahead = wrap(to - open);
    step(ahead <= count / 2 ? ahead : ahead - count);
  };

  /* --- پخش خودکار ------------------------------------------------------ */

  const [paused, setPaused] = React.useState(false);
  const [inView, setInView] = React.useState(false);

  React.useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(!!e?.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const playing = !paused && inView && !reduced && count > 1;

  React.useEffect(() => {
    if (!playing) return;
    const t = window.setTimeout(() => step(1), INTERVAL);
    return () => clearTimeout(t);
  }, [playing, open, step]);

  /* --- صفحه‌کلید (راست‌به‌چپ: چپ یعنی بعدی) ---------------------------- */

  const onKeyDown = (e: React.KeyboardEvent) => {
    const by = ({ ArrowLeft: 1, ArrowRight: -1 } as Record<string, number | undefined>)[e.key];
    if (by === undefined) return;
    e.preventDefault();
    step(by);
  };

  if (!count) return null;

  /* --- رندر ------------------------------------------------------------- */

  const slat = "10px";
  const hovering = hover >= 0 && hover <= 3 && !reduced;
  const shareOf = (col: number) => (!hovering ? SHARES[col]! : hover === col ? STRETCHED[col]! : SQUEEZED[col]!);
  const widthOf = (col: number) => {
    if (col < 0 || col > 3) return slat;
    if (col === 0) return `calc(var(--sq-hero) + var(--sq-room) * ${shareOf(0)})`;
    return `calc(var(--sq-room) * ${shareOf(col)})`;
  };

  const vars = {
    "--sq-h": "clamp(190px, 34cqi, 380px)",
    "--sq-gap": "clamp(8px, 1.6cqi, 16px)",
    "--sq-slat-gap": "6px",
    "--sq-ms": `${ms}ms`,
    // پنل باز ۱۶:۹ است، ولی روی صفحهٔ باریک بیشتر از ۶۴٪ عرض نمی‌گیرد
    "--sq-hero": "min(calc(var(--sq-h) * 16 / 9), 64cqi)",
    "--sq-room": `calc(100cqi - var(--sq-hero) - ${slats} * var(--sq-slat-gap) - 3 * var(--sq-gap) - ${slats} * ${slat})`,
  } as React.CSSProperties;

  const move = `translateX(calc(${slid} * (${slat} + var(--sq-gap))))`;

  return (
    <div
      ref={root}
      className="pump-showcase flex w-full flex-col"
      style={{ containerType: "inline-size", ...vars }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => {
        setPaused(false);
        setHover(-1);
      }}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      {/* شمارنده و دکمه‌ها */}
      <div className="mb-4 flex items-center justify-between gap-4">
        <p className="font-mono text-label tracking-[0.2em] text-[var(--fg-subtle)]" aria-hidden>
          <span className="text-[var(--brand-text)]">{toFaDigits(String(open + 1).padStart(2, "0"))}</span>
          {" / "}
          {toFaDigits(String(count).padStart(2, "0"))}
        </p>
        <div className="flex gap-2">
          {/* دکمهٔ سمت راست (پیکان به راست) نوع بعدی را می‌آورد، چون ردیف از سمت راست جلو می‌آید */}
          <ArrowButton label="نوع بعدی" dir="prev" onClick={() => step(1)} />
          <ArrowButton label="نوع قبلی" dir="next" onClick={() => step(-1)} />
        </div>
      </div>

      {/*
        انتخاب مستقیم. روی گوشی ستون‌های کناری نوار ۸ تا ۱۶ پیکسل‌اند و با انگشت
        زده نمی‌شوند؛ همین ردیف جای آن‌ها را می‌گیرد. از sm به بالا فقط برای
        صفحه‌خوان و صفحه‌کلید است.
      */}
      <nav
        ref={railRef}
        aria-label="پرش به نوع پمپ"
        className="relative -mx-[var(--gutter)] mb-3 flex gap-2 overflow-x-auto px-[var(--gutter)] [scrollbar-width:none] sm:sr-only [&::-webkit-scrollbar]:hidden"
      >
        {types.map((t, i) => (
          <button
            key={t.slug}
            type="button"
            onClick={() => go(i)}
            aria-current={i === open || undefined}
            className="h-10 shrink-0 whitespace-nowrap rounded-full border border-[var(--border-default)] px-3.5 text-micro text-[var(--fg-secondary)] transition-colors aria-[current]:border-[var(--border-brand)] aria-[current]:bg-[var(--brand-soft)] aria-[current]:text-[var(--brand-text)]"
          >
            {t.name}
          </button>
        ))}
      </nav>

      {/*
        نوار — چیدمان چپ‌به‌راست. منطق جابه‌جایی (translateX منفی برای جلو رفتن)
        برای چیدمان LTR نوشته شده؛ قبلاً نوار جهت rtl صفحه را به ارث می‌برد و
        آینه هم می‌شد، پس حرکت در جهت اشتباه انجام می‌شد و در پایان انیمیشن
        کارت‌ها ناگهان سر جایشان می‌پریدند. ظاهر همان قبلی است: پنل باز سمت چپ.
      */}
      <div className="w-full overflow-hidden" style={{ height: "var(--sq-h)" }}>
        <div dir="ltr" style={{ height: "100%" }}>
          <div
            role="tablist"
            aria-label="انواع پمپ"
            aria-orientation="horizontal"
            onKeyDown={onKeyDown}
            className="flex h-full w-max"
            style={{
              transform: move,
              transition: still ? "none" : "transform var(--sq-ms) var(--ease-out-expo)",
            }}
          >
            {cards.map((card, place) => {
              const col = place + column;
              const type = types[card.slide]!;
              const front = col === 0;
              const named = col >= 0 && col <= 2;

              return (
                <button
                  key={card.key}
                  type="button"
                  role="tab"
                  id={`${ids}-tab-${card.key}`}
                  aria-selected={front}
                  aria-controls={`${ids}-panel`}
                  // برچسب همان متن دیدنی کارت جلو را با همان ترتیب دارد (WCAG 2.5.3: نام دسترس‌پذیر باید متن دیدنی را در بر بگیرد)
                  aria-label={`${type.name} ${toFaDigits(type.productCount)} مدل · ${toFaDigits(type.brandCount)} برند`}
                  tabIndex={front ? 0 : -1}
                  onMouseMove={() => setHover(col)}
                  onClick={() => (col > 0 ? step(col) : undefined)}
                  className="pump-card group relative isolate h-full shrink-0 cursor-pointer overflow-hidden bg-[var(--bg-elev-2)] p-0 outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-base)]"
                  data-front={front}
                  style={{
                    width: widthOf(col),
                    marginLeft: place === 0 ? 0 : col < 4 ? "var(--sq-gap)" : "var(--sq-slat-gap)",
                    borderRadius: `min(14px, calc(${widthOf(col)} / 2))`,
                    transitionProperty: "width, margin-left",
                    transitionDuration: still ? "0s" : "var(--sq-ms)",
                    transitionTimingFunction: "var(--ease-out-expo)",
                  }}
                >
                  {/* محتوای کارت راست‌به‌چپ */}
                  <span dir="rtl" className="absolute inset-0">
                    {/* عکس همیشه در یک قاب ثابت ۱۶:۹ کشیده می‌شود؛ کارت فقط مقدارش را نشان می‌دهد */}
                    <span
                      className="absolute inset-y-0 left-1/2 -translate-x-1/2"
                      style={{ width: "var(--sq-hero)", minWidth: "100%" }}
                    >
                      {type.hero ? (
                        <ProductPhoto
                          src={type.hero.url}
                          alt={front ? type.hero.alt : ""}
                          backdrop={type.hero.backdrop}
                          sizes="(min-width: 1024px) 700px, 70vw"
                          pad="9%"
                          imageClassName="transition-transform duration-700 [transition-timing-function:var(--ease-out-expo)] group-data-[front=true]:scale-100 scale-[1.08]"
                        />
                      ) : (
                        <span className="product-plate absolute inset-0" />
                      )}
                    </span>

                    {/* سایهٔ پایین برای خوانایی برچسب */}
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[rgb(12_12_14/0.72)] via-transparent to-transparent transition-opacity duration-500"
                      style={{ opacity: named ? 1 : 0 }}
                    />

                    {/* شمارهٔ نوع */}
                    <span
                      aria-hidden
                      data-side={!front || undefined}
                      className="pump-side-label absolute end-3 top-3 rounded-full bg-[rgb(12_12_14/0.55)] px-2 py-0.5 font-mono text-micro text-white/80 backdrop-blur-sm transition-opacity duration-500"
                      style={{ opacity: named ? 1 : 0 }}
                    >
                      {toFaDigits(String(card.slide + 1).padStart(2, "0"))}
                    </span>

                    {/* برچسب: در پنل باز بزرگ، در ستون‌های کناری کوچک */}
                    <span
                      aria-hidden
                      data-side={!front || undefined}
                      className="pump-side-label pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-start gap-1 p-4 text-start sm:p-5"
                      style={{
                        opacity: named ? 1 : 0,
                        transition: "opacity var(--sq-ms) var(--ease-out-expo)",
                      }}
                    >
                      <span
                        className={cn(
                          "font-display font-bold leading-snug text-white transition-[font-size] duration-500",
                          front ? "text-lg sm:text-2xl" : "line-clamp-2 text-xs sm:text-sm",
                        )}
                      >
                        {type.name}
                      </span>
                      {front && (
                        <span className="font-mono text-label text-white/70">
                          {toFaDigits(type.productCount)} مدل · {toFaDigits(type.brandCount)} برند
                        </span>
                      )}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* پیشرفت پخش خودکار */}
      <div className="relative mt-3 h-px w-full overflow-hidden bg-[var(--border-hairline)]" aria-hidden>
        <span
          key={`${open}-${playing}`}
          className="pump-progress absolute inset-y-0 start-0 bg-[var(--brand)]"
          data-playing={playing}
          style={{ "--interval": `${INTERVAL}ms` } as React.CSSProperties}
        />
      </div>

      {/* متن و نمونه‌های نوع باز */}
      <div id={`${ids}-panel`} role="tabpanel" aria-live="polite" className="mt-6 grid">
        {types.map((type, i) => {
          const shown = i === open;
          return (
            <div
              key={type.slug}
              aria-hidden={!shown}
              className="col-start-1 row-start-1 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-10"
              style={{
                opacity: shown ? 1 : 0,
                visibility: shown ? "visible" : "hidden",
                pointerEvents: shown ? "auto" : "none",
                transform: shown ? "none" : "translateY(6px)",
                transition: `opacity var(--sq-ms) var(--ease-out-expo), transform var(--sq-ms) var(--ease-out-expo), visibility var(--sq-ms)`,
              }}
            >
              <div>
                <h3 className="font-display text-xl font-bold sm:text-2xl">{type.name}</h3>
                {type.description && (
                  <p className="mt-3 max-w-[60ch] text-sm leading-8 text-[var(--fg-muted)]">{type.description}</p>
                )}

                <dl className="mt-5 flex flex-wrap gap-x-6 gap-y-3 text-sm">
                  <Fact label="مدل" value={toFaDigits(type.productCount)} />
                  <Fact label="برند" value={toFaDigits(type.brandCount)} />
                  {type.hp && (
                    <Fact
                      label="توان"
                      value={
                        type.hp.min === type.hp.max
                          ? `${faNum(type.hp.min)} اسب`
                          : `${faNum(type.hp.min)} تا ${faNum(type.hp.max)} اسب`
                      }
                    />
                  )}
                </dl>

                {type.brands.length > 0 && (
                  <p className="mt-4 text-meta text-[var(--fg-subtle)]">
                    بیشتر از {type.brands.join("، ")}
                    {type.brandCount > type.brands.length && " و…"}
                  </p>
                )}

                <Link
                  href={`/products?category=${type.slug}`}
                  tabIndex={shown ? 0 : -1}
                  className="group/cta mt-6 inline-flex h-11 items-center gap-2 rounded-md bg-[var(--brand)] px-5 text-sm font-medium text-[var(--fg-on-brand)] transition-all duration-300 hover:bg-[var(--brand-hover)] hover:shadow-[var(--shadow-brand)]"
                >
                  همهٔ {toFaDigits(type.productCount)} مدل {type.name}
                  <Chevron className="size-3.5 transition-transform group-hover/cta:-translate-x-1" />
                </Link>
              </div>

              {type.picks.length > 0 && (
                <ul className="m-rail grid content-start gap-2 [--rail-item:78%] sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
                  {type.picks.map((p) => (
                    <li key={p.id}>
                      <Link
                        href={`/products/${p.slug}`}
                        tabIndex={shown ? 0 : -1}
                        className="group/pick flex h-full items-center gap-3 rounded-lg border border-[var(--border-subtle)] p-2.5 transition-colors hover:border-[var(--border-brand)] hover:bg-[var(--brand-soft)] xl:flex-col xl:items-stretch"
                      >
                        <ProductThumb
                          src={p.imageUrl!}
                          backdrop={p.imageBackdrop}
                          width={160}
                          className="size-16 shrink-0 rounded-md xl:aspect-square xl:size-auto xl:w-full"
                        />
                        <span className="min-w-0">
                          {p.brandName && (
                            <span className="block text-micro text-[var(--fg-subtle)]">{p.brandName}</span>
                          )}
                          <span className="line-clamp-2 text-meta leading-6 transition-colors group-hover/pick:text-[var(--brand-text)]">
                            {p.name}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>

    </div>
  );
}

/* -------------------------------- اجزا ---------------------------------- */

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <dt className="sr-only">{label}</dt>
      {/* برچسب دیدنی هم داخل dd است: در dl جز dt و dd فرزند دیگری مجاز نیست */}
      <dd className="flex items-baseline gap-1.5">
        <span className="font-display text-lg font-bold text-[var(--fg-primary)]">{value}</span>
        {label !== "توان" && <span className="text-[var(--fg-muted)]" aria-hidden>{label}</span>}
      </dd>
    </div>
  );
}

function Chevron({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M10 3 5 8l5 5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ArrowButton({ label, dir, onClick }: { label: string; dir: "prev" | "next"; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid size-10 place-items-center rounded-md border border-[var(--border-default)] text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-brand)] hover:text-[var(--brand)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]"
    >
      {/* راست‌به‌چپ: «بعدی» به چپ اشاره می‌کند */}
      <Chevron className={cn("size-4", dir === "prev" && "rotate-180")} />
    </button>
  );
}
