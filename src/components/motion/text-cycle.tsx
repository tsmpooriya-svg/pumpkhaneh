"use client";

import * as React from "react";

/**
 * تیتری که بین چند عبارت می‌چرخد — الهام از «Text Cycle» / «Word Rotate» در
 * 21st.dev. هر عبارت با محو و بالا آمدن وارد می‌شود (`.text-cycle` در CSS).
 *
 * صفحه‌خوان فقط عبارت اول را می‌خواند و چرخش برایش پنهان است؛ با «کاهش
 * حرکت» هم روی عبارت اول می‌ماند.
 */
export function TextCycle({
  phrases,
  interval = 3400,
  startEvent,
}: {
  phrases: readonly string[];
  interval?: number;
  /** اگر داده شود، چرخش تا رسیدن این رویداد روی window شروع نمی‌شود */
  startEvent?: string;
}) {
  const [i, setI] = React.useState(0);

  React.useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let id = 0;
    const start = () => {
      window.clearInterval(id);
      id = window.setInterval(() => {
        // وقتی تب دیده نمی‌شود نچرخد
        if (!document.hidden) setI((n) => (n + 1) % phrases.length);
      }, interval);
    };
    const ready = !startEvent || (window as unknown as { __pkHeroDone?: boolean }).__pkHeroDone;
    if (ready) start();
    else window.addEventListener(startEvent, start, { once: true });
    return () => {
      window.clearInterval(id);
      if (startEvent) window.removeEventListener(startEvent, start);
    };
  }, [phrases.length, interval, startEvent]);

  return (
    <>
      <span className="sr-only">{phrases[0]}</span>
      <span aria-hidden key={i} className="text-cycle inline-block">
        {phrases[i]}
      </span>
    </>
  );
}
