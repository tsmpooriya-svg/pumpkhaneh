"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";

import "lenis/dist/lenis.css";

/** عنصرهایی که با سرعت اسکرول کمی «جا می‌مانند» — حس اینرسی، فقط با ماوس */
const DRIFT_TARGETS = "main h1, main h2.text-section, main .pcard-frame";
/** سرعتی (پیکسل در فریم) که اثر در آن به بیشینه می‌رسد */
const VELOCITY_FULL = 45;
/** بیشینهٔ جابه‌جایی اینرسی (پیکسل) */
const DRIFT_PX = 10;

/** expo-out: تند شروع می‌شود و خیلی نرم می‌نشیند؛ در t=1 دقیقاً به ۱ می‌رسد */
const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

/**
 * اسکرول نرم کل سایت عمومی — Lenis، به‌اضافهٔ دو حرکت کوچک که از خودِ اسکرول می‌آیند:
 *
 *   • نوار پیشرفت مسی بالای صفحه که با اسکرول پر می‌شود.
 *   • «اینرسی»: تیترها و قاب عکس کارت‌ها به اندازهٔ سرعت اسکرول چند پیکسل عقب
 *     می‌مانند و با ایستادن اسکرول نرم سر جایشان برمی‌گردند. فقط translate (روی
 *     compositor)، با ویژگی مستقل translate تا با transform کج‌شدن کارت قاطی نشود.
 *
 * چرا duration و نه lerp؟ با lerp، Lenis در انتهای مسیر وقتی فاصله زیر حدود نیم
 * پیکسل می‌شود یک‌باره به مقصد می‌پرد و سرعت ناگهان صفر می‌شود؛ همان «پرش ریز آخر»
 * بود. منحنی زمانی expo-out دقیقاً با سرعت صفر روی مقصد می‌نشیند.
 *
 * فقط چرخ ماوس و تاچ‌پد نرم می‌شوند. روی لمسی اسکرول بومی می‌ماند (syncTouch خاموش)،
 * اینرسی هم فقط با نشانگر دقیق (ماوس) روشن است، و با «کاهش حرکت» هیچ‌کدام اجرا نمی‌شوند.
 *
 * وقتی پنجره‌ای (جست‌وجو، منوی موبایل، مودال) اسکرول صفحه را با overflow: hidden روی
 * body قفل می‌کند، یا صفحهٔ بارگذاری روی html، Lenis هم می‌ایستد. autoToggle خاموش است:
 * آن روی html می‌گذارد overflow: clip و قفل body را از کار می‌اندازد (globals.css).
 */
export function SmoothScroll() {
  const barRef = React.useRef<HTMLDivElement>(null);
  const lenisRef = React.useRef<Lenis | null>(null);
  const driftRef = React.useRef<HTMLElement[]>([]);
  const pathname = usePathname();

  React.useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      autoRaf: true,
      duration: 1.35,
      easing: easeOutExpo,
      wheelMultiplier: 0.95,
      smoothWheel: true,
      syncTouch: false,
      stopInertiaOnNavigate: true,
      // پنل سبد، فهرست‌های بلند و هر جعبهٔ اسکرول‌دار دیگر بومی اسکرول می‌شوند
      allowNestedScroll: true,
      prevent: (node) => Boolean(node.closest?.('[role="dialog"], [data-lenis-prevent]')),
    });
    lenisRef.current = lenis;

    let lastShift = "";
    const onScroll = (l: Lenis) => {
      const bar = barRef.current;
      if (bar) bar.style.transform = `scaleX(${l.progress.toFixed(4)})`;
      const drift = driftRef.current;
      if (!drift.length) return;
      const v = Math.max(-1, Math.min(1, l.velocity / VELOCITY_FULL));
      // اسکرول رو به پایین: عنصر کمی پایین‌تر می‌ماند، انگار دنبال صفحه کشیده می‌شود
      const shift = `0 ${(Math.round(v * DRIFT_PX * 4) / 4).toFixed(2)}px`;
      if (shift === lastShift) return;
      lastShift = shift;
      for (const el of drift) el.style.translate = shift;
    };
    lenis.on("scroll", onScroll);
    onScroll(lenis);

    const body = document.body;
    const root = document.documentElement;
    const sync = () => {
      if (body.style.overflow === "hidden" || root.style.overflow === "hidden") lenis.stop();
      else lenis.start();
    };
    const observer = new MutationObserver(sync);
    observer.observe(body, { attributes: true, attributeFilter: ["style"] });
    observer.observe(root, { attributes: true, attributeFilter: ["style"] });
    sync();

    return () => {
      observer.disconnect();
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // با هر صفحهٔ تازه: هدف اینرسی دوباره پیدا می‌شود و Lenis با جای واقعی اسکرول هم‌گام می‌شود
  React.useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;

    // Next ابتدا DOM مسیر جدید را می‌گذارد و بعد scroll restoration را اعمال می‌کند.
    // خواندن مقدار قدیمی در همین فریم باعث می‌شود Lenis یک فریم عقب بماند و صفحه بپرد.
    let firstFrame = 0;
    let secondFrame = 0;
    firstFrame = requestAnimationFrame(() => {
      secondFrame = requestAnimationFrame(() => {
        const current = lenisRef.current;
        if (!current) return;
        current.scrollTo(window.scrollY, { immediate: true, force: true });
        current.resize();
      });
    });

    const drift = window.matchMedia("(pointer: fine)").matches
      ? Array.from(document.querySelectorAll<HTMLElement>(DRIFT_TARGETS))
      : [];
    drift.forEach((el) => el.classList.add("scroll-drift"));
    driftRef.current = drift;
    return () => {
      cancelAnimationFrame(firstFrame);
      cancelAnimationFrame(secondFrame);
      drift.forEach((el) => {
        el.classList.remove("scroll-drift");
        el.style.translate = "";
      });
      driftRef.current = [];
    };
  }, [pathname]);

  return <div ref={barRef} className="scroll-progress" aria-hidden />;
}
