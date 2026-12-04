"use client";

import Link from "next/link";
import * as React from "react";

import { toFaDigits } from "@/lib/utils";

/**
 * نمای انفجاری الکتروپمپ — الهام از «Sticky Scroll Reveal» در 21st.dev.
 *
 * بخش چند برابر ارتفاع صفحه است و صحنه داخلش sticky می‌ماند. با اسکرول،
 * الکتروپمپ مونتاژشده در امتداد محورش باز می‌شود و هر قطعه برچسب و لینک
 * دسته‌اش را می‌گیرد. حرکت فقط با یک متغیر CSS (--e) انجام می‌شود که در هر
 * فریم اسکرول نوشته می‌شود؛ React دوباره رندر نمی‌شود.
 *
 * برای کسی که حرکت کم را خواسته، صحنه از ابتدا باز است و sticky ندارد.
 */

export type ExplodedPart = { slug: string; name: string; count: number };

type PartGeom = {
  key: string;
  /** مرکز قطعه در حالت مونتاژ و در حالت باز، در مختصات viewBox ۱۲۰۰ */
  asm: number;
  exp: number;
  /** بالای قطعه برای خط راهنما */
  top: number;
  draw: React.ReactNode;
};

const VB_W = 1200;
const VB_H = 440;
const CY = 250;

const GEOM: PartGeom[] = [
  {
    key: "motor",
    asm: 330,
    exp: 150,
    top: -110,
    draw: (
      <>
        <rect x={-115} y={-80} width={230} height={160} rx={14} />
        <path d="M-115 -48h230M-115 -16h230M-115 16h230M-115 48h230" opacity=".45" />
        <path d="M-115 -80c-30 0-40 20-40 80s10 80 40 80" />
        <rect x={-34} y={-108} width={68} height={28} rx={4} />
        <path d="M-90 80l-12 34h64l-12-34M90 80l12 34H38l12-34" />
        <path d="M115 -10h20v20h-20" />
      </>
    ),
  },
  {
    key: "bearing",
    asm: 462,
    exp: 330,
    top: -42,
    draw: (
      <>
        <rect x={-18} y={-40} width={36} height={80} rx={4} />
        <rect x={-18} y={-14} width={36} height={28} />
        <circle cx={0} cy={-27} r={8} />
        <circle cx={0} cy={27} r={8} />
      </>
    ),
  },
  {
    key: "coupling",
    asm: 505,
    exp: 460,
    top: -38,
    draw: (
      <>
        <rect x={-32} y={-36} width={26} height={72} rx={4} />
        <rect x={6} y={-36} width={26} height={72} rx={4} />
        <path d="M-6 -22h12M-6 0h12M-6 22h12" />
      </>
    ),
  },
  {
    key: "adapter",
    asm: 585,
    exp: 600,
    top: -100,
    draw: (
      <>
        <path d="M-52 -64v128M52 -98v196" />
        <path d="M-52 -64L52 -98M-52 64L52 98" />
        <rect x={-14} y={-46} width={44} height={30} rx={4} opacity=".55" />
        <rect x={-14} y={16} width={44} height={30} rx={4} opacity=".55" />
      </>
    ),
  },
  {
    key: "mechanical-seal",
    asm: 650,
    exp: 735,
    top: -44,
    draw: (
      <>
        <rect x={-22} y={-42} width={12} height={84} rx={3} />
        <rect x={10} y={-42} width={12} height={84} rx={3} />
        <path d="M-10 -30l5 6-5 6 5 6-5 6 5 6-5 6 5 6-5 6 5 6M10 -30l-5 6 5 6-5 6 5 6-5 6 5 6-5 6 5 6-5 6" opacity=".6" />
      </>
    ),
  },
  {
    key: "impeller",
    asm: 690,
    exp: 850,
    top: -112,
    draw: (
      <>
        <path d="M-16 -110c8 40 8 180 0 220M16 -96c-6 40-6 152 0 192" />
        <rect x={-22} y={-24} width={44} height={48} rx={6} />
        <path d="M-12 -96l26 70M-12 96l26-70M-14 -60l28 34M-14 60l28-34" opacity=".55" />
      </>
    ),
  },
  {
    key: "casing",
    asm: 770,
    exp: 1040,
    top: -168,
    draw: (
      <>
        <path d="M-90 -120h120c50 0 80 40 80 120s-30 120-80 120h-120z" />
        <rect x={-32} y={-168} width={64} height={48} rx={4} />
        <path d="M-44 -168h88" strokeWidth={4} />
        <rect x={110} y={-32} width={44} height={64} rx={4} />
        <path d="M154 -44v88" strokeWidth={4} />
        <path d="M-60 120l-14 30h120l-14-30" />
      </>
    ),
  },
];

/** نیم‌ضلع کادر هر قطعه برای نقشهٔ کوچک موبایل (واحد viewBox) */
const BOX: Record<string, number> = {
  motor: 170,
  bearing: 52,
  coupling: 50,
  adapter: 112,
  "mechanical-seal": 54,
  impeller: 124,
  casing: 182,
};

const LABEL: Record<string, string> = {
  motor: "موتور و خازن",
  bearing: "بلبرینگ",
  coupling: "کوپلینگ",
  adapter: "واسطه",
  "mechanical-seal": "مکانیکال سیل",
  impeller: "پروانه",
  casing: "بدنه پمپ",
};

/** کلید هندسه ← اسلاگ دسته در کاتالوگ */
const SLUG: Record<string, string> = {
  motor: "pump-accessories",
  bearing: "bearing",
  coupling: "coupling",
  adapter: "adapter",
  "mechanical-seal": "mechanical-seal",
  impeller: "impeller",
  casing: "centrifugal-pumps",
};

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function ExplodedPump({ parts }: { parts: ExplodedPart[] }) {
  const sectionRef = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const counts = Object.fromEntries(parts.map((p) => [p.slug, p.count]));

  React.useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      stage.style.setProperty("--e", "1");
      return;
    }
    let raf = 0;
    const update = () => {
      raf = 0;
      // موبایل: صحنهٔ اسکرولی نداریم؛ پمپ مونتاژشده می‌ماند و قطعه‌ها زیرش فهرست می‌شوند
      if (window.innerWidth < 640) {
        stage.style.setProperty("--e", "0");
        return;
      }
      const r = section.getBoundingClientRect();
      const span = r.height - window.innerHeight;
      // ۱۵٪ اول و آخر مسیر ثابت می‌ماند تا حالت مونتاژ و باز هر دو دیده شوند
      const raw = span > 0 ? -r.top / span : 1;
      const t = Math.min(1, Math.max(0, (raw - 0.15) / 0.65));
      stage.style.setProperty("--e", ease(t).toFixed(4));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="exploded-title"
      className="relative border-b border-[var(--border-hairline)] sm:motion-safe:h-[190vh]"
    >
      <div
        ref={stageRef}
        className="flex flex-col justify-center overflow-hidden py-14 sm:py-16 sm:motion-safe:sticky sm:motion-safe:top-0 sm:motion-safe:h-svh"
        style={{ "--e": 0 } as React.CSSProperties}
      >
        <div className="shell">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow mb-3">نمای انفجاری</p>
              <h2 id="exploded-title" className="font-display text-section font-bold">
                یک الکتروپمپ، هفت قطعهٔ یدکی
              </h2>
              <p className="mt-3 max-w-[52ch] text-[var(--fg-muted)]">
                <span className="max-sm:hidden">اسکرول کنید تا پمپ در امتداد محورش باز شود. </span>
                روی هر قطعه بزنید تا همهٔ مدل‌هاش رو ببینید.
              </p>
            </div>
            <p dir="ltr" className="hidden font-mono text-label tracking-[0.2em] text-[var(--fg-subtle)] sm:block">
              ASSEMBLY <span className="exploded-meter" aria-hidden /> EXPLODED
            </p>
          </div>

          <div className="relative mt-6 sm:mt-28">
            <svg
              viewBox={`0 0 ${VB_W} ${VB_H}`}
              className="block w-full overflow-visible"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <defs>
                <linearGradient id="xp-cu" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="var(--copper-200)" />
                  <stop offset=".5" stopColor="var(--brand)" />
                  <stop offset="1" stopColor="var(--copper-700)" />
                </linearGradient>
              </defs>
              {/* محور */}
              <path
                d={`M20 ${CY}H${VB_W - 20}`}
                stroke="var(--fg-subtle)"
                strokeWidth={0.8}
                strokeDasharray="18 6 3 6"
                opacity=".6"
              />
              {GEOM.map((g) => (
                <g
                  key={g.key}
                  className="exploded-part"
                  style={{ "--x0": g.asm, "--dx": g.exp - g.asm } as React.CSSProperties}
                >
                  <g transform={`translate(0 ${CY})`} stroke="url(#xp-cu)" strokeWidth={2.2}>
                    {g.draw}
                  </g>
                  {/* خط راهنما تا برچسب */}
                  <path
                    className="exploded-leader"
                    d={`M0 ${CY + g.top - 8}V40`}
                    stroke="var(--fg-subtle)"
                    strokeWidth={0.8}
                    strokeDasharray="2 4"
                  />
                </g>
              ))}
            </svg>

            {/* برچسب‌ها — HTML تا متن فارسی و لینک درست رندر شوند */}
            <ol className="pointer-events-none absolute inset-x-0 top-0 h-full">
              {GEOM.map((g, i) => {
                const slug = SLUG[g.key]!;
                const count = counts[slug] ?? 0;
                return (
                  <li
                    key={g.key}
                    className="exploded-label absolute top-0"
                    style={
                      {
                        "--l0": (g.asm / VB_W) * 100,
                        "--dl": ((g.exp - g.asm) / VB_W) * 100,
                      } as React.CSSProperties
                    }
                  >
                    <Link
                      href={`/products?category=${slug}`}
                      className="pointer-events-auto block -translate-y-full whitespace-nowrap rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] px-3 py-2 text-center shadow-[var(--shadow-md)] transition-colors hover:border-[var(--border-brand)]"
                    >
                      <span className="block font-mono text-label text-[var(--brand-text)]">
                        {toFaDigits(String(i + 1).padStart(2, "0"))}
                      </span>
                      <span className="block text-sm font-medium">{LABEL[g.key]}</span>
                      <span className="block font-mono text-micro text-[var(--fg-subtle)]">
                        {toFaDigits(count)} قلم
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* موبایل — فهرست عمودی روی یک محور، الهام از «Vertical Stepper» در 21st.dev.
              هر قطعه با نقشهٔ کوچک خودش، به همان ترتیبی که روی محور پمپ می‌نشیند. */}
          <ol className="relative mt-8 sm:hidden">
            <span
              className="absolute inset-y-6 start-[2.25rem] border-s border-dashed border-[var(--border-default)]"
              aria-hidden
            />
            {GEOM.map((g, i) => {
              const slug = SLUG[g.key]!;
              const box = BOX[g.key] ?? 120;
              return (
                <li key={g.key} className="relative">
                  <Link
                    href={`/products?category=${slug}`}
                    className="flex items-center gap-4 rounded-lg py-2 pe-2 transition-colors active:bg-[var(--bg-elev-1)]"
                  >
                    <span className="relative grid size-[4.5rem] shrink-0 place-items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elev-1)]">
                      <svg
                        viewBox={`${-box} ${-box} ${box * 2} ${box * 2}`}
                        className="size-12 text-[var(--brand)]"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={box / 22}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden
                      >
                        {g.draw}
                      </svg>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-mono text-label text-[var(--brand-text)]">
                        {toFaDigits(String(i + 1).padStart(2, "0"))}
                      </span>
                      <span className="block text-base font-medium">{LABEL[g.key]}</span>
                    </span>
                    <span className="font-mono text-micro text-[var(--fg-subtle)]">{toFaDigits(counts[slug] ?? 0)} قلم</span>
                    <svg viewBox="0 0 16 16" className="size-3.5 shrink-0 text-[var(--fg-subtle)]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                      <path d="M10 3 5 8l5 5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </Link>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
