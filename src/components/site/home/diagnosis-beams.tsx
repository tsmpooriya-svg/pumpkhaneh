"use client";

import Link from "next/link";
import * as React from "react";

import { DomainIcon } from "@/components/ui/icons";
import { cn, toFaDigits } from "@/lib/utils";

/**
 * عیب‌یاب — الهام از «Animated Beam» (Magic UI) در 21st.dev.
 *
 * ستون علامت‌ها (آنچه کاربر می‌بیند یا می‌شنود) و ستون قطعه‌ها (آنچه باید
 * بخرد). با انتخاب یک علامت، پرتوهای مسی از آن به قطعه‌های مرتبط می‌روند.
 * مسیرها از روی جای واقعی عناصر اندازه گرفته می‌شوند و با تغییر اندازه صفحه
 * دوباره ساخته می‌شوند. روی موبایل پرتو نداریم؛ قطعه‌های مرتبط زیر علامت
 * فهرست می‌شوند.
 */

export type Symptom = { slug: string; name: string; question: string; parts: string[] };
export type DiagPart = { slug: string; name: string; icon: string | null; count: number };

type Beam = { slug: string; d: string };

const PARTS_PREVIEW = 8;

export function DiagnosisBeams({ symptoms, parts }: { symptoms: Symptom[]; parts: DiagPart[] }) {
  const [active, setActive] = React.useState(0);
  // فهرست کامل قطعه‌ها بلند است: اول چند تا، بقیه با «بیشتر»
  const [showAll, setShowAll] = React.useState(false);
  const [beams, setBeams] = React.useState<Beam[]>([]);
  const boxRef = React.useRef<HTMLDivElement>(null);
  const symRefs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const partRefs = React.useRef<Record<string, HTMLAnchorElement | null>>({});

  const current = symptoms[active]!;
  const related = React.useMemo(() => new Set(current.parts), [current]);

  const measure = React.useCallback(() => {
    const box = boxRef.current;
    const from = symRefs.current[active];
    if (!box || !from || window.innerWidth < 1024) {
      setBeams([]);
      return;
    }
    const b = box.getBoundingClientRect();
    const f = from.getBoundingClientRect();
    // RTL: علامت‌ها سمت راست‌اند؛ پرتو از لبهٔ چپ علامت شروع می‌شود
    const x1 = f.left - b.left;
    const y1 = f.top + f.height / 2 - b.top;
    const next: Beam[] = [];
    for (const slug of current.parts) {
      const el = partRefs.current[slug];
      if (!el) continue;
      const p = el.getBoundingClientRect();
      const x2 = p.right - b.left;
      const y2 = p.top + p.height / 2 - b.top;
      const mid = (x1 + x2) / 2;
      next.push({ slug, d: `M${x1} ${y1}C${mid} ${y1} ${mid} ${y2} ${x2} ${y2}` });
    }
    setBeams(next);
  }, [active, current]);

  React.useLayoutEffect(() => {
    measure();
  }, [measure]);

  React.useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(box);
    return () => ro.disconnect();
  }, [measure]);

  return (
    <div ref={boxRef} className="relative">
      {/* پرتوها */}
      <svg data-pause-offscreen className="pointer-events-none absolute inset-0 hidden size-full overflow-visible lg:block" fill="none" aria-hidden>
        <defs>
          <linearGradient id="beam-cu" x1="1" y1="0" x2="0" y2="0">
            <stop offset="0" stopColor="var(--brand)" stopOpacity="0" />
            <stop offset=".35" stopColor="var(--brand)" />
            <stop offset="1" stopColor="var(--copper-200)" />
          </linearGradient>
        </defs>
        {beams.map((b, i) => (
          <g key={`${active}-${b.slug}`}>
            <path d={b.d} stroke="var(--border-default)" strokeWidth={1} />
            <path
              d={b.d}
              stroke="url(#beam-cu)"
              strokeWidth={2}
              strokeLinecap="round"
              pathLength={100}
              className="beam-flow"
              style={{ animationDelay: `${i * 160}ms` }}
            />
          </g>
        ))}
      </svg>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(8rem,0.9fr)_minmax(0,1fr)]">
        {/* علامت‌ها */}
        <ul role="tablist" aria-label="علامت‌ها" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
          {symptoms.map((s, i) => (
            <li key={s.slug} role="presentation" className="shrink-0 lg:shrink">
              <button
                ref={(el) => {
                  symRefs.current[i] = el;
                }}
                type="button"
                role="tab"
                aria-selected={i === active}
                onClick={() => setActive(i)}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                className={cn(
                  "w-full rounded-lg border px-4 py-3 text-start transition-[border-color,background-color] duration-200",
                  i === active
                    ? "border-[var(--border-brand)] bg-[var(--brand-soft)]"
                    : "border-[var(--border-subtle)] hover:border-[var(--border-default)]",
                )}
              >
                <span className="block font-mono text-label text-[var(--fg-subtle)]">{s.name}</span>
                <span className={cn("mt-0.5 block text-sm font-medium", i === active && "text-[var(--brand-text)]")}>
                  {s.question}
                </span>
              </button>
            </li>
          ))}
        </ul>

        {/* فضای پرتوها + لینک راهنما */}
        <div className="hidden items-end justify-center pb-2 lg:flex">
          <Link
            href={`/solutions/${current.slug}`}
            className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-base)] px-4 py-1.5 text-micro text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-brand)] hover:text-[var(--brand-text)]"
          >
            راهنمای کامل «{current.name}»
          </Link>
        </div>

        {/* قطعه‌ها */}
        <div>
          <p className="mb-3 text-micro text-[var(--fg-subtle)] lg:hidden">قطعه‌های احتمالی برای «{current.question}»</p>
          <ul className="grid grid-cols-2 gap-2 lg:grid-cols-1">
            {parts.map((p, i) => {
              const on = related.has(p.slug);
              // قطعهٔ مرتبط همیشه دیده می‌شود تا پرتو به آن برسد
              const folded = !on && !showAll && i >= PARTS_PREVIEW;
              return (
                <li key={p.slug} className={cn(!on && "max-lg:hidden", folded && "lg:hidden")}>
                  <Link
                    ref={(el) => {
                      partRefs.current[p.slug] = el;
                    }}
                    href={`/products?category=${p.slug}`}
                    className={cn(
                      "flex items-center gap-3 rounded-lg border px-3 py-2 transition-[opacity,border-color,background-color] duration-300",
                      on
                        ? "border-[var(--border-brand)] bg-[var(--bg-elev-1)] opacity-100"
                        : "border-[var(--border-hairline)] opacity-35 hover:opacity-70",
                    )}
                  >
                    <DomainIcon name={p.icon} className={cn("size-7 shrink-0", on ? "text-[var(--brand)]" : "text-[var(--fg-subtle)]")} />
                    <span className="min-w-0 flex-1 truncate text-sm">{p.name}</span>
                    <span className="font-mono text-micro text-[var(--fg-subtle)]">{toFaDigits(p.count)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {parts.length > PARTS_PREVIEW && (
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              aria-expanded={showAll}
              className="mt-3 hidden rounded-md px-3 py-1.5 text-micro font-medium text-[var(--brand-text)] transition-colors hover:bg-[var(--bg-elev-1)] lg:inline-block"
            >
              {showAll ? "بستن" : `بیشتر — همهٔ ${toFaDigits(parts.length)} قطعه`}
            </button>
          )}
          <Link
            href={`/solutions/${current.slug}`}
            className="mt-4 inline-block text-micro font-medium text-[var(--brand-text)] lg:hidden"
          >
            راهنمای کامل «{current.name}»
          </Link>
        </div>
      </div>
    </div>
  );
}
