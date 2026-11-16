"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";

import { ProductThumb } from "@/components/site/product-photo";
import { DomainIcon } from "@/components/ui/icons";
import { cn, toFaDigits } from "@/lib/utils";

/**
 * جستجوی زندهٔ هیرو — الهام از «Action Search Bar» و «Command Search» در 21st.dev.
 *
 * همان‌جا تایپ می‌کنید و نتیجه‌ها زیر نوار باز می‌شوند؛ دیالوگ جدا لازم نیست.
 *   • خالی و در فوکوس: گروه‌های کاتالوگ به‌صورت «اقدام» (مثل Raycast)
 *   • در حال تایپ: تا پنج نتیجهٔ زنده با تصویر، کد فنی و دسته
 *   • ↑ ↓ برای حرکت، Enter برای رفتن، Esc برای بستن
 * نمونه‌های چرخان جای placeholder را می‌گیرند («Placeholders And Vanish Input»).
 * از همان ‎/api/search‎ دیالوگ Ctrl+K استفاده می‌کند.
 */

export type SearchGroup = { slug: string; name: string; icon: string | null; count: number };

type Hit = {
  id: string;
  name: string;
  slug: string;
  model: string | null;
  categoryName: string;
  brandName: string | null;
  imageUrl: string | null;
};

const QUICK = ["6203", "مکانیکال سیل", "پرشر سوئیچ", "ترموستات مستغرق", "دیافراگم"];

const EXAMPLES = [
  "نام قطعه یا کد فنی، مثلاً ۶۲۰۳",
  "مکانیکال سیل شفت ۱۲",
  "رله مشعل گازی",
  "دیافراگم منبع ۶۰ لیتری",
  "دینام فن‌کوئل سقفی",
  "شیر یک‌طرفه آذر",
];

function RollingPlaceholder() {
  const [i, setI] = React.useState(0);
  React.useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setI((n) => (n + 1) % EXAMPLES.length), 3200);
    return () => window.clearInterval(id);
  }, []);
  return (
    <span key={i} className="placeholder-roll block truncate">
      {EXAMPLES[i]}
    </span>
  );
}

export function HeroSearch({ className = "", groups }: { className?: string; groups: SearchGroup[] }) {
  const router = useRouter();
  const boxRef = React.useRef<HTMLDivElement>(null);
  const listId = React.useId();
  const [query, setQuery] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const [fetched, setFetched] = React.useState<Hit[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [active, setActive] = React.useState(-1);

  const q = query.trim();
  const hits = q ? fetched.slice(0, 5) : [];
  // ردیف‌های قابل انتخاب: نتیجه‌ها هنگام تایپ، گروه‌ها وقتی خالی است
  const rows = q
    ? hits.map((h) => ({ key: h.id, href: `/products/${h.slug}` }))
    : groups.map((g) => ({ key: g.slug, href: `/products?category=${g.slug}` }));

  React.useEffect(() => {
    if (!q) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: controller.signal });
        const data = (await res.json()) as { items?: Hit[] };
        setFetched(res.ok ? (data.items ?? []) : []);
        setActive(-1);
      } catch {
        /* لغو شد */
      } finally {
        setLoading(false);
      }
    }, 220);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [q]);

  // بستن با کلیک بیرون
  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  function go(href: string) {
    setOpen(false);
    router.push(href);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, rows.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, -1));
    } else if (e.key === "Escape") {
      setOpen(false);
      setActive(-1);
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const row = rows[active];
    if (row) go(row.href);
    else if (q) go(`/products?q=${encodeURIComponent(q)}`);
  }

  return (
    <div className={className}>
      <div ref={boxRef} className="relative">
        <form
          role="search"
          onSubmit={onSubmit}
          className={cn(
            "liquid-glass-strong relative flex h-16 items-center gap-3 border ps-5 pe-2",
            "transition-[border-color,box-shadow] duration-200",
            open
              ? "rounded-t-lg border-[var(--border-brand)] shadow-[var(--shadow-brand)]"
              : "rounded-lg border-[var(--border-default)] hover:border-[var(--border-brand)]",
          )}
        >
          <svg viewBox="0 0 20 20" className="size-5 shrink-0 text-[var(--brand)]" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
            <circle cx="9" cy="9" r="6" />
            <path d="m13.5 13.5 3.5 3.5" strokeLinecap="round" />
          </svg>

          <span className="relative h-full min-w-0 flex-1">
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpen(true);
              }}
              onFocus={() => setOpen(true)}
              onKeyDown={onKeyDown}
              role="combobox"
              aria-expanded={open}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
              aria-label="جستجوی قطعه با نام یا کد فنی"
              autoComplete="off"
              enterKeyHint="search"
              className="size-full bg-transparent text-base outline-none [&::-webkit-search-cancel-button]:hidden"
            />
            {!query && (
              <span aria-hidden className="pointer-events-none absolute inset-0 flex items-center overflow-hidden text-[var(--fg-muted)]">
                <RollingPlaceholder />
              </span>
            )}
          </span>

          {loading && <span className="anim-spin size-4 shrink-0 rounded-full border-2 border-[var(--brand)] border-t-transparent" aria-hidden />}
          <kbd className="hidden shrink-0 rounded-sm border border-[var(--border-subtle)] px-2 py-1 font-mono text-micro text-[var(--fg-subtle)] md:block">
            Ctrl K
          </kbd>
          <button
            type="submit"
            className="flex h-12 shrink-0 items-center rounded-md bg-[var(--brand)] px-5 text-sm font-medium text-[var(--fg-on-brand)] transition-colors hover:bg-[var(--brand-hover)]"
          >
            جستجو
          </button>
        </form>

        {open && (
          <div
            id={listId}
            role="listbox"
            aria-label={q ? "نتایج جستجو" : "گروه‌های کاتالوگ"}
            className="anim-fade-in liquid-glass-strong absolute inset-x-0 top-full z-30 overflow-hidden rounded-b-lg border border-t-0 border-[var(--border-brand)]"
          >
            <p className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-2 font-mono text-label text-[var(--fg-subtle)]">
              <span>{q ? "نتایج" : "میان‌بر گروه‌ها"}</span>
              <span dir="ltr" className="hidden sm:inline">↑ ↓ · Enter · Esc</span>
            </p>

            {!q &&
              groups.map((g, i) => (
                <Link
                  key={g.slug}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  href={`/products?category=${g.slug}`}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex items-center gap-3 px-5 py-2.5 transition-colors",
                    i === active ? "bg-[var(--brand-soft)]" : "hover:bg-[var(--bg-elev-3)]",
                  )}
                >
                  <DomainIcon name={g.icon} className="size-7 shrink-0 text-[var(--brand)]" />
                  <span className="min-w-0 flex-1 truncate text-sm">{g.name}</span>
                  <span className="font-mono text-micro text-[var(--fg-subtle)]">{toFaDigits(g.count)} قلم</span>
                </Link>
              ))}

            {q &&
              hits.map((h, i) => (
                <Link
                  key={h.id}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  href={`/products/${h.slug}`}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex items-center gap-3 px-5 py-2.5 transition-colors",
                    i === active ? "bg-[var(--brand-soft)]" : "hover:bg-[var(--bg-elev-3)]",
                  )}
                >
                  {h.imageUrl && <ProductThumb src={h.imageUrl} className="size-10 rounded-sm" />}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{h.name}</span>
                    <span className="block truncate text-micro text-[var(--fg-subtle)]">
                      {[h.brandName, h.categoryName].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  {h.model && (
                    <span dir="ltr" className="shrink-0 font-mono text-micro text-[var(--brand-text)]">
                      {h.model}
                    </span>
                  )}
                </Link>
              ))}

            {q && !loading && hits.length === 0 && (
              <p className="px-5 py-6 text-sm text-[var(--fg-muted)]">
                چیزی با «{q}» پیدا نشد. همهٔ اقلام انبار روی سایت نیست؛ کد رو تلفنی هم می‌تونید استعلام بگیرید.
              </p>
            )}

            {q && (
              <Link
                href={`/products?q=${encodeURIComponent(q)}`}
                onClick={() => setOpen(false)}
                className="flex items-center justify-between border-t border-[var(--border-hairline)] px-5 py-3 text-sm font-medium text-[var(--brand-text)] transition-colors hover:bg-[var(--bg-elev-3)]"
              >
                همهٔ نتایج «{q}»
                <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                  <path d="M10 3 5 8l5 5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </Link>
            )}
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-micro text-[var(--fg-subtle)]">پرجستجو:</span>
        {QUICK.map((term) => (
          <button
            key={term}
            type="button"
            onClick={() => {
              setQuery(term);
              setOpen(true);
            }}
            className="rounded-sm border border-[var(--border-subtle)] px-2.5 py-1 text-micro text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-brand)] hover:text-[var(--brand)]"
          >
            {term}
          </button>
        ))}
      </div>
    </div>
  );
}
