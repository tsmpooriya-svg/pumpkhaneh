"use client";

import * as React from "react";
import Lenis from "lenis";

import "lenis/dist/lenis.css";

/**
 * اسکرول نرم صفحهٔ اصلی — Lenis.
 *
 * فقط چرخ ماوس و تاچ‌پد نرم می‌شوند. روی گوشی و تبلت اسکرول بومی دست‌نخورده می‌ماند
 * (syncTouch خاموش) و با «کاهش حرکت» اصلاً روشن نمی‌شود.
 *
 * Lenis خودِ اسکرول پنجره را جابه‌جا می‌کند، پس بخش‌هایی که جایشان را از
 * getBoundingClientRect می‌خوانند (نمای انفجاری، ویترین پمپ‌ها) بی‌تغییر کار می‌کنند.
 *
 * وقتی پنجره‌ای (جست‌وجو، منوی موبایل، مودال) اسکرول صفحه را با overflow: hidden روی
 * body قفل می‌کند، Lenis هم می‌ایستد؛ وگرنه چرخ ماوس صفحهٔ پشت پنجره را جابه‌جا می‌کرد.
 * قفل صفحهٔ بارگذاری روی html است و autoToggle همان را می‌بیند.
 */
export function SmoothScroll() {
  React.useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      autoRaf: true,
      autoToggle: true,
      // سریع‌تر از پیش‌فرض (0.1) تا اسکرول نرم باشد ولی از دست کاربر عقب نماند
      lerp: 0.14,
      smoothWheel: true,
      syncTouch: false,
      // پنل سبد، فهرست‌های بلند و هر جعبهٔ اسکرول‌دار دیگر بومی اسکرول می‌شوند
      allowNestedScroll: true,
      prevent: (node) => Boolean(node.closest?.('[role="dialog"], [data-lenis-prevent]')),
    });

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
    };
  }, []);

  return null;
}
