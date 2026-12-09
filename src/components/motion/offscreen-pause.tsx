"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

/**
 * انیمیشن‌های بی‌پایان (نوار برندها، مدار قطعه‌های هیرو، پرتوهای تشخیص، چراغ
 * «باز است» فوتر) را وقتی بیرون از دیدند متوقف می‌کند.
 *
 * بعضی از این‌ها روی compositor اجرا نمی‌شوند (stroke-dashoffset، یا فرزندانی با
 * backdrop-filter) و حتی بیرون از دید هر فریم رشتهٔ اصلی را بیدار می‌کنند؛ روی
 * گوشی میان‌رده همین باعث لگ اسکرول بقیهٔ صفحه می‌شد. هر عنصر با
 * `data-pause-offscreen` زیر نظر است؛ بیرون از دید `data-offscreen` می‌گیرد و
 * CSS (globals.css) انیمیشن‌های خودش و فرزندانش را pause می‌کند. نزدیک دید
 * (۱۵۰ پیکسل زودتر) از همان‌جا ادامه می‌دهند، پس چیزی که کاربر می‌بیند فرقی
 * نمی‌کند.
 */
export function OffscreenPause() {
  const pathname = usePathname();

  React.useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) entry.target.removeAttribute("data-offscreen");
          else entry.target.setAttribute("data-offscreen", "");
        }
      },
      { rootMargin: "150px" },
    );
    const watched = new Set<Element>();
    const scan = () => {
      for (const el of document.querySelectorAll("[data-pause-offscreen]")) {
        if (watched.has(el)) continue;
        watched.add(el);
        io.observe(el);
      }
    };
    scan();
    // بخش‌هایی که بعداً رندر می‌شوند (مثلاً بعد از بار شدن داده یا باز شدن)
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      mo.disconnect();
      io.disconnect();
      for (const el of watched) el.removeAttribute("data-offscreen");
    };
  }, [pathname]);

  return null;
}
