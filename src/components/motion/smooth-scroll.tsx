"use client";

import * as React from "react";
import Lenis from "lenis";

import "lenis/dist/lenis.css";

/** عنصرهایی که با سرعت اسکرول کمی «جا می‌مانند» — حس اینرسی، فقط با ماوس */
const DRIFT_TARGETS = "main h2.text-section, main .pcard-frame";
/** سرعتی (پیکسل در فریم) که اثر در آن به بیشینه می‌رسد */
const VELOCITY_FULL = 45;

/**
 * اسکرول نرم صفحهٔ اصلی — Lenis، به‌اضافهٔ دو حرکت کوچک که از خودِ اسکرول می‌آیند:
 *
 *   • نوار پیشرفت مسی بالای صفحه که با اسکرول پر می‌شود.
 *   • «اینرسی»: تیترهای بخش‌ها و قاب عکس کارت‌ها به اندازهٔ سرعت اسکرول چند پیکسل
 *     عقب می‌مانند و با ایستادن اسکرول نرم سر جایشان برمی‌گردند. فقط translate
 *     (روی compositor)، و با ویژگی مستقل translate تا با transform کج‌شدن کارت قاطی نشود.
 *
 * فقط چرخ ماوس و تاچ‌پد نرم می‌شوند. روی لمسی اسکرول بومی می‌ماند (syncTouch خاموش)،
 * اینرسی هم فقط با نشانگر دقیق (ماوس) روشن است، و با «کاهش حرکت» هیچ‌کدام اجرا نمی‌شوند.
 *
 * Lenis خودِ اسکرول پنجره را جابه‌جا می‌کند، پس بخش‌هایی که جایشان را از
 * getBoundingClientRect می‌خوانند (نمای انفجاری، ویترین پمپ‌ها) بی‌تغییر کار می‌کنند.
 *
 * وقتی پنجره‌ای (جست‌وجو، منوی موبایل، مودال) اسکرول صفحه را با overflow: hidden روی
 * body قفل می‌کند، Lenis هم می‌ایستد؛ وگرنه چرخ ماوس صفحهٔ پشت پنجره را جابه‌جا می‌کرد.
 * قفل صفحهٔ بارگذاری روی html است و autoToggle همان را می‌بیند.
 */
export function SmoothScroll() {
  const barRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      autoRaf: true,
      autoToggle: true,
      // نرم و کمی کش‌دار، ولی نه آن‌قدر که نمای انفجاری از دست کاربر عقب بماند
      lerp: 0.1,
      wheelMultiplier: 0.95,
      smoothWheel: true,
      syncTouch: false,
      // پنل سبد، فهرست‌های بلند و هر جعبهٔ اسکرول‌دار دیگر بومی اسکرول می‌شوند
      allowNestedScroll: true,
      prevent: (node) => Boolean(node.closest?.('[role="dialog"], [data-lenis-prevent]')),
    });

    const drift = window.matchMedia("(pointer: fine)").matches
      ? Array.from(document.querySelectorAll<HTMLElement>(DRIFT_TARGETS))
      : [];
    drift.forEach((el) => el.classList.add("scroll-drift"));

    let lastShift = "";
    const onScroll = (l: Lenis) => {
      const bar = barRef.current;
      if (bar) bar.style.transform = `scaleX(${l.progress.toFixed(4)})`;
      if (!drift.length) return;
      const v = Math.max(-1, Math.min(1, l.velocity / VELOCITY_FULL));
      // اسکرول رو به پایین: عنصر کمی پایین‌تر می‌ماند، انگار دنبال صفحه کشیده می‌شود
      const shift = `0 ${(v * 10).toFixed(1)}px`;
      if (shift === lastShift) return;
      lastShift = shift;
      for (const el of drift) el.style.translate = shift;
    };
    lenis.on("scroll", onScroll);
    onScroll(lenis);

    const body = document.body;
    const sync = () => {
      if (body.style.overflow === "hidden") lenis.stop();
      else lenis.start();
    };
    const observer = new MutationObserver(sync);
    observer.observe(body, { attributes: true, attributeFilter: ["style"] });
    sync();

    return () => {
      observer.disconnect();
      lenis.destroy();
      drift.forEach((el) => {
        el.classList.remove("scroll-drift");
        el.style.translate = "";
      });
    };
  }, []);

  return <div ref={barRef} className="scroll-progress" aria-hidden />;
}
