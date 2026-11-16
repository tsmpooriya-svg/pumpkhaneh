"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * =============================================================================
 *  ردیف خودکار موبایل
 * =============================================================================
 *  فقط روی موبایل (زیر ۶۴۰ پیکسل) کار می‌کند؛ روی صفحهٔ بزرگ همان شبکهٔ عادی
 *  است و این کامپوننت هیچ کاری نمی‌کند.
 *
 *  دو حالت، تا دو بخش صفحهٔ اصلی شبیه هم نشوند:
 *    slide — ردیف افقی (m-rail) هر چند ثانیه یک کارت جلو می‌رود و بعد از
 *            آخری از اول شروع می‌کند. الگوی «Auto Scroll Carousel» در 21st.dev.
 *    deck  — کارت‌ها مثل یک دسته روی هم‌اند و کارت رویی هر بار به ته دسته
 *            می‌رود؛ نوارهای پیشرفت بالای آن مثل استوری نشان می‌دهند کجاییم.
 *            الگوی «Stacked Cards» و «Stories» در 21st.dev.
 *
 *  پخش فقط وقتی جلو می‌رود که بخش دیده شود. لمس یا کشیدن کاربر آن را چند ثانیه
 *  نگه می‌دارد تا با دست او دعوا نکند، و با «حرکت کمتر» اصلاً شروع نمی‌شود.
 * =============================================================================
 */

const MOBILE = "(max-width: 639.98px)";
const RESUME_AFTER = 4500;

type Props = {
  as?: "div" | "ol" | "ul";
  mode: "slide" | "deck";
  /** میلی‌ثانیه بین دو قدم */
  interval: number;
  className?: string;
  /** برچسب صفحه‌خوان برای نوارهای پیشرفت در حالت deck */
  label?: string;
  children: React.ReactNode;
};

function useMobileMotion() {
  const [ok, setOk] = React.useState(false);
  React.useEffect(() => {
    const mobile = window.matchMedia(MOBILE);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const read = () => setOk(mobile.matches && !reduced.matches);
    read();
    mobile.addEventListener("change", read);
    reduced.addEventListener("change", read);
    return () => {
      mobile.removeEventListener("change", read);
      reduced.removeEventListener("change", read);
    };
  }, []);
  return ok;
}

export function AutoRail({ as = "div", mode, interval, className, label, children }: Props) {
  const ref = React.useRef<HTMLElement>(null);
  const active = useMobileMotion();
  const [index, setIndex] = React.useState(0);
  const [inView, setInView] = React.useState(false);
  const [heldUntil, setHeldUntil] = React.useState(0);
  const count = React.Children.count(children);

  // فقط فرزندان واقعی شمرده می‌شوند — خط تزئینی مراحل (span) جزو کارت‌ها نیست
  const items = React.useCallback(
    () => [...(ref.current?.children ?? [])].filter((el) => !el.hasAttribute("aria-hidden")) as HTMLElement[],
    [],
  );

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(!!e?.isIntersecting), { threshold: 0.45 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const hold = React.useCallback(() => setHeldUntil(Date.now() + RESUME_AFTER), []);

  // قدم بعدی
  React.useEffect(() => {
    if (!active || !inView || count < 2) return;
    const wait = Math.max(interval, heldUntil - Date.now());
    const t = window.setTimeout(() => setIndex((i) => (i + 1) % count), wait);
    return () => clearTimeout(t);
  }, [active, inView, count, interval, index, heldUntil]);

  // slide: ردیف را تا کارت فعلی می‌لغزاند (فیزیکی حساب می‌شود، پس در راست‌به‌چپ هم درست است)
  React.useEffect(() => {
    if (mode !== "slide" || !active) return;
    const rail = ref.current;
    const target = items()[index];
    if (!rail || !target) return;
    const pad = parseFloat(getComputedStyle(rail).paddingInlineStart) || 0;
    const delta = target.getBoundingClientRect().right - (rail.getBoundingClientRect().right - pad);
    rail.scrollTo({ left: rail.scrollLeft + delta, behavior: "smooth" });
  }, [mode, active, index, items]);

  // slide: اگر کاربر خودش کشید، جای فعلی را از روی اسکرول بخوان تا پرش برعکس نکند
  React.useEffect(() => {
    if (mode !== "slide") return;
    const rail = ref.current;
    if (!rail) return;
    let t = 0;
    const onUser = () => {
      hold();
      window.clearTimeout(t);
      t = window.setTimeout(() => {
        const r = rail.getBoundingClientRect().right;
        const list = items();
        let best = 0;
        list.forEach((el, i) => {
          if (Math.abs(el.getBoundingClientRect().right - r) < Math.abs(list[best]!.getBoundingClientRect().right - r)) best = i;
        });
        setIndex(best);
      }, 160);
    };
    rail.addEventListener("touchstart", hold, { passive: true });
    rail.addEventListener("wheel", onUser, { passive: true });
    rail.addEventListener("touchend", onUser, { passive: true });
    return () => {
      window.clearTimeout(t);
      rail.removeEventListener("touchstart", hold);
      rail.removeEventListener("wheel", onUser);
      rail.removeEventListener("touchend", onUser);
    };
  }, [mode, hold, items]);

  // deck: هر کارت جای خودش را در دسته می‌گیرد
  React.useLayoutEffect(() => {
    if (mode !== "deck") return;
    items().forEach((el, i) => el.setAttribute("data-pos", String((i - index + count) % count)));
  }, [mode, index, count, items]);

  // deck: کشیدن افقی کارت رویی را عوض می‌کند
  const start = React.useRef<number | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    if (mode !== "deck" || !active) return;
    start.current = e.clientX;
    hold();
  };
  const onPointerUp = (e: React.PointerEvent) => {
    if (start.current === null) return;
    const dx = e.clientX - start.current;
    start.current = null;
    if (Math.abs(dx) < 40) return;
    // راست‌به‌چپ: کشیدن به راست یعنی بعدی
    setIndex((i) => (i + (dx > 0 ? 1 : -1) + count) % count);
  };

  const Tag = as as "div";
  return (
    <>
      {mode === "deck" && active && count > 1 && (
        <div className="mb-4 flex gap-1.5" role="group" aria-label={label}>
          {Array.from({ length: count }, (_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`مورد ${i + 1}`}
              aria-current={i === index}
              onClick={() => {
                hold();
                setIndex(i);
              }}
              className="relative h-1 flex-1 overflow-hidden rounded-full bg-[var(--border-default)]"
            >
              <span
                key={`${index}-${inView}`}
                className="deck-bar absolute inset-y-0 start-0 bg-[var(--brand)]"
                data-state={i < index ? "done" : i === index && inView ? "run" : "idle"}
                style={{ "--interval": `${interval}ms` } as React.CSSProperties}
              />
            </button>
          ))}
        </div>
      )}
      <Tag
        ref={ref as React.Ref<HTMLDivElement>}
        className={cn(mode === "deck" && "m-deck", className)}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (start.current = null)}
      >
        {children}
      </Tag>
    </>
  );
}
