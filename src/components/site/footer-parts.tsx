"use client";

import * as React from "react";

import { siteConfig } from "@/config/site";
import { toFaDigits } from "@/lib/utils";
import { useMounted } from "@/lib/use-mounted";

/* -------------------------------------------------------------------------- */
/*  نشانگر زندهٔ «باز / بسته» — الگوی «Status» (diceui) در 21st.dev            */
/* -------------------------------------------------------------------------- */

const DAY_NAMES = ["یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه", "شنبه"];
const WEEKDAY_INDEX: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
};
const faTime = (hhmm: string) => toFaDigits(hhmm.replace(/^0/, ""));

/** روز و دقیقهٔ فعلی به وقت تهران، مستقل از ساعت دستگاه بیننده */
function tehranNow() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Tehran",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return { day: WEEKDAY_INDEX[get("weekday")] ?? 0, minutes: Number(get("hour")) * 60 + Number(get("minute")) };
}

function computeStatus() {
  const hours = siteConfig.contact.openingHours;
  const { day, minutes } = tehranNow();
  const today = hours.find((h) => h.days.includes(day));
  if (today && minutes >= toMin(today.open) && minutes < toMin(today.close)) {
    return { open: true, text: `الان بازه · تا ${faTime(today.close)}` };
  }
  // اولین روز و ساعت بازشدن بعدی
  for (let i = 0; i < 8; i += 1) {
    const d = (day + i) % 7;
    const slot = hours.find((h) => h.days.includes(d));
    if (!slot) continue;
    if (i === 0 && minutes >= toMin(slot.open)) continue;
    const when = i === 0 ? "امروز" : i === 1 ? "فردا" : DAY_NAMES[d];
    return { open: false, text: `بسته‌ست · ${when} ${faTime(slot.open)} باز می‌شه` };
  }
  return { open: false, text: "بسته‌ست" };
}

export function OpenStatus() {
  const mounted = useMounted();
  const [, tick] = React.useReducer((n: number) => n + 1, 0);

  // هر دقیقه دوباره حساب می‌شود
  React.useEffect(() => {
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, []);

  if (!mounted) {
    return <span className="inline-block h-8 w-44 rounded-full bg-[var(--bg-elev-3)] opacity-50" aria-hidden />;
  }
  const status = computeStatus();

  return (
    <span
      className="liquid-glass-sm inline-flex h-8 items-center gap-2 rounded-full ps-3 pe-3.5 text-micro font-medium"
      role="status"
    >
      <span data-pause-offscreen className="relative flex size-2">
        {status.open && (
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-[var(--ok)] opacity-60 motion-reduce:hidden" />
        )}
        <span className={`relative inline-flex size-2 rounded-full ${status.open ? "bg-[var(--ok)]" : "bg-[var(--fg-subtle)]"}`} />
      </span>
      <span className={status.open ? "text-[var(--ok-text)]" : "text-[var(--fg-secondary)]"}>{status.text}</span>
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  داک شبکه‌های اجتماعی — «macOS Dock» / «Mac-Style Floating Dock» در 21st.dev */
/* -------------------------------------------------------------------------- */

export type DockItem = { label: string; href: string; path: string };

const BASE = 44; // px
const MAX = 64;
const RANGE = 120;

export function SocialDock({ items }: { items: DockItem[] }) {
  const ref = React.useRef<HTMLUListElement>(null);

  // بزرگ‌نمایی با نوشتن مستقیم اندازه روی DOM؛ بدون رندر React در هر حرکت
  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    ref.current?.querySelectorAll<HTMLElement>("[data-dock-item]").forEach((el) => {
      const r = el.getBoundingClientRect();
      const d = Math.abs(e.clientX - (r.left + r.width / 2));
      const size = d > RANGE ? BASE : BASE + (MAX - BASE) * Math.cos((d / RANGE) * (Math.PI / 2));
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
    });
  };
  const onLeave = () => {
    ref.current?.querySelectorAll<HTMLElement>("[data-dock-item]").forEach((el) => {
      el.style.width = "";
      el.style.height = "";
    });
  };

  return (
    <ul
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className="liquid-glass inline-flex h-[4.25rem] items-end gap-2 self-start rounded-2xl px-3 pb-3"
      aria-label="شبکه‌های اجتماعی"
    >
      {items.map((item) => (
        <li key={item.href} className="group relative">
          <a
            href={item.href}
            // پیوند تماس (tel:) باید همان‌جا شماره‌گیر گوشی را باز کند، نه یک زبانهٔ خالی
            {...(item.href.startsWith("tel:") ? {} : { target: "_blank", rel: "noopener noreferrer" })}
            aria-label={item.label}
            data-dock-item
            className="dock-item grid size-11 place-items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] text-[var(--fg-secondary)] transition-[width,height,color,background-color,border-color] duration-150 ease-out hover:border-[var(--brand)] hover:bg-[var(--brand)] hover:text-[var(--fg-on-brand)]"
          >
            <svg viewBox="0 0 24 24" className="size-[45%]" fill="currentColor" aria-hidden>
              <path d={item.path} />
            </svg>
          </a>
          {/* برچسب شناور بالای آیکون */}
          <span className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-md bg-[var(--fg-primary)] px-2 py-1 text-label text-[var(--fg-inverse)] opacity-0 transition-[opacity,transform] duration-150 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100">
            {item.label}
          </span>
        </li>
      ))}
    </ul>
  );
}
