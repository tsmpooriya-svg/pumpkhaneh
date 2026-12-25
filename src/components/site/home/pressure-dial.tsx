"use client";

import Link from "next/link";
import * as React from "react";

import { DomainIcon } from "@/components/ui/icons";
import { cn, toFaDigits } from "@/lib/utils";

/**
 * «منبع و پرشر سوئیچ برای ساختمون شما» — الهام از «Rotary Dial» و
 * «Circular Volume Dial Slider» در 21st.dev.
 *
 * موبایل‌اول:
 *   • روی گوشی گیج فقط نمایشگر است و با دکمه‌های بزرگ − و + کار می‌کند، تا
 *     کشیدن انگشت روی آن جلوی اسکرول صفحه را نگیرد.
 *   • از تبلت به بالا عقربه را هم می‌شود کشید؛ کلیدهای جهت همیشه کار می‌کنند.
 * نتیجه روی یک «نوار فشار» دیده می‌شود: بازهٔ کار پمپ و جای باد منبع.
 * قاعدهٔ محاسبه سرانگشتی است و همین روی صفحه گفته می‌شود.
 */

const MIN = 1;
const MAX = 15;
const START = 135; // درجه، ساعت‌گرد از محور +x (مختصات SVG)
const SWEEP = 270;
const SCALE_MAX = 8; // بار

const UNIT_STEPS = [
  { label: "۱ تا ۲", max: 2 },
  { label: "۳ تا ۴", max: 4 },
  { label: "۵ تا ۸", max: 8 },
  { label: "۹ تا ۱۶", max: 16 },
] as const;

const round1 = (n: number) => Math.round(n * 10) / 10;
const fa1 = (n: number) => toFaDigits(n.toFixed(1).replace(".", "٫"));

function polar(cx: number, cy: number, r: number, deg: number) {
  const a = (deg * Math.PI) / 180;
  return { x: Math.round((cx + r * Math.cos(a)) * 100) / 100, y: Math.round((cy + r * Math.sin(a)) * 100) / 100 };
}
function arc(cx: number, cy: number, r: number, from: number, to: number) {
  const s = polar(cx, cy, r, from);
  const e = polar(cx, cy, r, to);
  return `M${s.x} ${s.y}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${e.x} ${e.y}`;
}

function recommend(floors: number, units: number) {
  // هر طبقه ≈ ۳ متر ≈ ۰٫۳ بار، به‌علاوهٔ حدود ۱ بار فشار کارکرد بالاترین شیر
  const cutIn = round1(1 + 0.3 * floors);
  const cutOut = round1(cutIn + 1);
  const precharge = round1(cutIn - 0.2);
  const tank = units <= 4 ? 60 : units <= 8 ? 100 : 150;
  /*
   * پرشر سوئیچ‌های کاتالوگ رنج فشار ثبت‌شده ندارند؛ پس به‌جای ادعای یک مدل
   * مشخص، به دستهٔ پرشر سوئیچ می‌بریم. منبع‌ها اما حجم مشخص دارند.
   */
  const sw = {
    href: "/products?category=pressure-switch",
    name: cutOut <= 2.8 ? "پرشر سوئیچ معمولی (قطع تا ۲٫۸ بار)" : `پرشر سوئیچ تنظیم‌دار (قطع روی ${fa1(cutOut)} بار)`,
  };
  const tankSlug =
    tank <= 60
      ? "منبع-دیافراگمی-۶۰-لیتری-با-درجه"
      : tank <= 100
        ? "منبع-دیافراگمی-۱۰۰-لیتری-با-درجه"
        : "منبع-دیافراگمی-۱۵۰-لیتری";
  const tankItem = {
    href: `/products/${encodeURIComponent(tankSlug)}`,
    name: `منبع دیافراگمی ${toFaDigits(String(tank))} لیتری`,
  };
  return { cutIn, cutOut, precharge, tank, sw, tankItem };
}

function StepButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="press grid size-12 shrink-0 place-items-center rounded-full border border-[var(--border-default)] text-[var(--fg-primary)] transition-colors hover:border-[var(--border-brand)] hover:text-[var(--brand)] disabled:opacity-35"
    >
      <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
        {children}
      </svg>
    </button>
  );
}

export function PressureDial() {
  const [floors, setFloors] = React.useState(4);
  const [units, setUnits] = React.useState(4);
  const dialRef = React.useRef<SVGSVGElement>(null);
  const dragging = React.useRef(false);

  const set = (v: number) => setFloors(Math.min(MAX, Math.max(MIN, Math.round(v))));

  const fromPointer = (e: React.PointerEvent) => {
    const svg = dialRef.current;
    if (!svg) return;
    const r = svg.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    let deg = ((Math.atan2(dy, dx) * 180) / Math.PI - START + 360) % 360;
    if (deg > SWEEP) deg = deg > SWEEP + (360 - SWEEP) / 2 ? 0 : SWEEP;
    set(MIN + (deg / SWEEP) * (MAX - MIN));
  };

  const t = (floors - MIN) / (MAX - MIN);
  const needle = START + SWEEP * t;
  const knob = polar(100, 100, 74, needle);
  const rec = recommend(floors, units);
  const tall = floors > 10 || units > 8;
  const pct = (bar: number) => `${(bar / SCALE_MAX) * 100}%`;

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] lg:grid lg:grid-cols-[minmax(0,24rem)_1fr]">
      {/* ورودی‌ها */}
      <div className="border-b border-[var(--border-hairline)] p-5 sm:p-8 lg:border-b-0 lg:border-e">
        <p id="dial-label" className="text-sm font-medium">
          ساختمون چند طبقه‌ست؟
        </p>

        <div className="mt-4 flex items-center justify-between gap-3">
          <StepButton label="یک طبقه کمتر" onClick={() => set(floors - 1)} disabled={floors <= MIN}>
            <path d="M4 10h12" />
          </StepButton>

          <svg
            ref={dialRef}
            viewBox="0 0 200 200"
            role="slider"
            tabIndex={0}
            aria-labelledby="dial-label"
            aria-valuemin={MIN}
            aria-valuemax={MAX}
            aria-valuenow={floors}
            aria-valuetext={`${floors} طبقه`}
            className="w-full max-w-44 select-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)] max-sm:pointer-events-none sm:max-w-60 sm:cursor-grab sm:touch-none sm:active:cursor-grabbing"
            onPointerDown={(e) => {
              dragging.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              fromPointer(e);
            }}
            onPointerMove={(e) => dragging.current && fromPointer(e)}
            onPointerUp={() => (dragging.current = false)}
            onPointerCancel={() => (dragging.current = false)}
            onKeyDown={(e) => {
              const step: Record<string, number> = { ArrowUp: 1, ArrowLeft: 1, ArrowDown: -1, ArrowRight: -1 };
              if (e.key in step) {
                e.preventDefault();
                set(floors + step[e.key]!);
              } else if (e.key === "Home" || e.key === "End") {
                e.preventDefault();
                set(e.key === "Home" ? MIN : MAX);
              }
            }}
          >
            <defs>
              <linearGradient id="dial-cu" x1="0" y1="1" x2="1" y2="0">
                <stop offset="0" stopColor="var(--copper-700)" />
                <stop offset="1" stopColor="var(--copper-200)" />
              </linearGradient>
              <radialGradient id="dial-face" cx="50%" cy="38%" r="62%">
                <stop offset="0" stopColor="var(--bg-elev-3)" />
                <stop offset="1" stopColor="var(--bg-base)" />
              </radialGradient>
            </defs>
            <circle cx="100" cy="100" r="97" fill="url(#dial-face)" stroke="var(--border-default)" />
            <circle cx="100" cy="100" r="91" fill="none" stroke="var(--border-hairline)" />
            {Array.from({ length: MAX - MIN + 1 }, (_, i) => {
              const deg = START + (SWEEP * i) / (MAX - MIN);
              const major = (i + MIN) % 5 === 0 || i === 0;
              const a = polar(100, 100, 87, deg);
              const b = polar(100, 100, major ? 78 : 82, deg);
              const lbl = polar(100, 100, 68, deg);
              return (
                <g key={i}>
                  <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={i + MIN <= floors ? "var(--brand)" : "var(--fg-subtle)"} strokeWidth={major ? 1.8 : 1} strokeLinecap="round" />
                  {major && (
                    <text x={lbl.x} y={lbl.y + 3.5} textAnchor="middle" fontSize="12" fill="var(--fg-muted)" fontFamily="var(--font-mono)">
                      {toFaDigits(i + MIN)}
                    </text>
                  )}
                </g>
              );
            })}
            <path d={arc(100, 100, 54, START, START + SWEEP)} stroke="var(--border-default)" strokeWidth="7" fill="none" strokeLinecap="round" />
            {t > 0.001 && <path d={arc(100, 100, 54, START, needle)} stroke="url(#dial-cu)" strokeWidth="7" fill="none" strokeLinecap="round" />}
            <line x1="100" y1="100" x2={knob.x} y2={knob.y} stroke="var(--brand)" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx={knob.x} cy={knob.y} r="6.5" fill="var(--brand)" stroke="var(--bg-base)" strokeWidth="2.5" />
            <circle cx="100" cy="100" r="25" fill="var(--bg-elev-1)" stroke="var(--border-default)" />
            <text x="100" y="107" textAnchor="middle" fontSize="22" fontWeight="800" fill="var(--fg-primary)" fontFamily="var(--font-display)">
              {toFaDigits(floors)}
            </text>
            <text x="100" y="150" textAnchor="middle" fontSize="12" fill="var(--fg-muted)" fontFamily="var(--font-sans)">
              طبقه
            </text>
          </svg>

          <StepButton label="یک طبقه بیشتر" onClick={() => set(floors + 1)} disabled={floors >= MAX}>
            <path d="M10 4v12M4 10h12" />
          </StepButton>
        </div>
        <p className="mt-3 hidden text-center text-micro text-[var(--fg-subtle)] sm:block">عقربه رو بکشید یا از کلیدهای جهت‌نما استفاده کنید</p>

        <fieldset className="mt-7">
          <legend className="mb-3 text-sm font-medium">چند واحد؟</legend>
          <div className="grid grid-cols-4 gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-1">
            {UNIT_STEPS.map((u) => (
              <button
                key={u.max}
                type="button"
                aria-pressed={units === u.max}
                onClick={() => setUnits(u.max)}
                className={cn(
                  "h-11 rounded-md text-sm transition-colors",
                  units === u.max
                    ? "bg-[var(--brand)] font-medium text-[var(--fg-on-brand)]"
                    : "text-[var(--fg-secondary)] hover:bg-[var(--bg-elev-3)]",
                )}
              >
                {u.label}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      {/* نتیجه */}
      <div className="p-5 sm:p-8" aria-live="polite">
        <p className="text-sm font-medium">پیشنهاد برای {toFaDigits(floors)} طبقه</p>

        {/* نوار فشار: بازهٔ کار پمپ (مسی) و باد منبع (آبی) روی مقیاس ۰ تا ۸ بار */}
        <div dir="ltr" className="mt-10">
          <div className="relative h-3 rounded-full bg-[var(--bg-inset)] ring-1 ring-[var(--border-subtle)]">
            <span
              className="absolute inset-y-0 rounded-full bg-[var(--brand)] transition-[left,width] duration-300 [transition-timing-function:var(--ease-out-expo)]"
              style={{ left: pct(rec.cutIn), width: pct(rec.cutOut - rec.cutIn) }}
            />
            <span
              className="absolute -inset-y-1.5 w-0.5 rounded-full bg-[var(--signal)] transition-[left] duration-300 [transition-timing-function:var(--ease-out-expo)]"
              style={{ left: pct(rec.precharge) }}
            />
            <span
              className="absolute bottom-full mb-2 -translate-x-1/2 whitespace-nowrap font-mono text-micro text-[var(--brand-text)] transition-[left] duration-300 [transition-timing-function:var(--ease-out-expo)]"
              style={{ left: pct((rec.cutIn + rec.cutOut) / 2) }}
            >
              <span dir="rtl">
                {fa1(rec.cutIn)} تا {fa1(rec.cutOut)} بار
              </span>
            </span>
          </div>
          <div className="mt-2 flex justify-between font-mono text-label text-[var(--fg-subtle)]">
            {[0, 2, 4, 6, 8].map((n) => (
              <span key={n}>{toFaDigits(n)}</span>
            ))}
          </div>
        </div>
        <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-micro text-[var(--fg-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-4 rounded-full bg-[var(--brand)]" aria-hidden /> بازهٔ کار پمپ
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-0.5 rounded-full bg-[var(--signal)]" aria-hidden /> باد منبع
          </span>
        </p>

        <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--border-hairline)] sm:grid-cols-4">
          {[
            ["روشن شدن پمپ", fa1(rec.cutIn), "بار"],
            ["خاموش شدن پمپ", fa1(rec.cutOut), "بار"],
            ["باد منبع", fa1(rec.precharge), "بار"],
            ["حجم منبع", toFaDigits(rec.tank), "لیتر"],
          ].map(([k, v, u]) => (
            <div key={k} className="bg-[var(--bg-elev-1)] p-3.5 sm:p-4">
              <dt className="text-micro text-[var(--fg-muted)]">{k}</dt>
              <dd className="mt-1 text-xl font-bold text-[var(--fg-primary)]">
                {v} <span className="text-micro font-normal text-[var(--fg-subtle)]">{u}</span>
              </dd>
            </div>
          ))}
        </dl>

        {tall ? (
          <p className="mt-5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4 text-sm leading-7 text-[var(--fg-secondary)]">
            ساختمون بالای ۱۰ طبقه یا ۸ واحد معمولاً به بوستر پمپ نیاز داره و باید دقیق محاسبه بشه.{" "}
            <Link href="/contact" className="font-medium text-[var(--brand-text)] underline underline-offset-4">
              مشخصات ساختمون رو بفرستید
            </Link>
          </p>
        ) : (
          <ul className="mt-5 grid gap-2 sm:grid-cols-2">
            {[
              { ...rec.sw, icon: "part:pressure" },
              { ...rec.tankItem, icon: "part:tank" },
            ].map((p) => (
              <li key={p.href}>
                <Link
                  href={p.href}
                  className="group flex h-full items-center gap-3 rounded-lg border border-[var(--border-subtle)] p-3 transition-colors hover:border-[var(--border-brand)] hover:bg-[var(--brand-soft)]"
                >
                  <DomainIcon name={p.icon} className="size-9 shrink-0 text-[var(--brand)]" />
                  <span className="min-w-0 flex-1 text-sm leading-6">{p.name}</span>
                  <svg viewBox="0 0 16 16" className="size-3.5 shrink-0 text-[var(--fg-subtle)] transition-transform group-hover:-translate-x-1 group-hover:text-[var(--brand)]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                    <path d="M10 3 5 8l5 5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <p className="mt-5 text-micro leading-6 text-[var(--fg-subtle)]">
          قاعدهٔ سرانگشتی: هر طبقه حدود ۰٫۳ بار، به‌علاوهٔ ۱ بار برای بالاترین شیر. لوله‌کشی طولانی یا آبگرمکن روی پشت‌بوم این عددها رو بیشتر می‌کنه.
        </p>
      </div>
    </div>
  );
}
