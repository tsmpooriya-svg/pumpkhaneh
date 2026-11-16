"use client";

import * as React from "react";

/**
 * بدنهٔ شیشه‌ای کارت آمار با نوری به رنگ وضعیت که دنبال نشانگر می‌آید
 * (الگوی «Spotlight Card» در 21st.dev). فقط متغیر CSS می‌نویسد.
 */
export function StatGlow({ tone, children }: { tone: string; children: React.ReactNode }) {
  return (
    <div
      className="liquid-glass relative h-full overflow-hidden rounded-2xl p-5"
      style={{ "--stat-tone": tone } as React.CSSProperties}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
      }}
    >
      <span aria-hidden className="stat-glow pointer-events-none absolute inset-0" />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-6 top-0 h-px"
        style={{ background: `linear-gradient(to left, transparent, ${tone}, transparent)` }}
      />
      <div className="relative">{children}</div>
    </div>
  );
}
