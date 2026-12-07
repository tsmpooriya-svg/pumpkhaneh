"use client";

import * as React from "react";

/**
 * نام‌نشان غول‌پیکر پایین فوتر — الهام از «Giant Wordmark Footer» و
 * «Footer With Newsletter» در 21st.dev.
 *
 * دو لایه روی هم: لایهٔ خط‌دور همیشه دیده می‌شود و لایهٔ مسی فقط در دایره‌ای
 * دور نشانگر (mask شعاعی با --mx/--my). روی لمسی که نشانگر نیست، نور یک‌بار
 * هنگام دیده‌شدن از روی نام رد می‌شود. تزئینی است و برای صفحه‌خوان پنهان.
 */
export function FooterWordmark({ text, breathe = false }: { text: string; breathe?: boolean }) {
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          el.setAttribute("data-seen", "");
          io.disconnect();
        }
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      dir="ltr"
      aria-hidden
      className={`wordmark relative select-none overflow-hidden${breathe ? " wordmark-breathe" : ""}`}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
        e.currentTarget.setAttribute("data-live", "");
      }}
      // در حالت نفس‌کشیدن، با رفتن نشانگر نور دوباره خودکار می‌شود
      onPointerLeave={breathe ? (e) => e.currentTarget.removeAttribute("data-live") : undefined}
    >
      <span className="wordmark-outline block">{text}</span>
      <span className="wordmark-fill absolute inset-0 block">{text}</span>
    </div>
  );
}
