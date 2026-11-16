"use client";

import * as React from "react";

/**
 * نقشهٔ خطی که وقتی وارد دید می‌شود خودش را می‌کشد — الهام از «Line Draw SVG»
 * در 21st.dev. کار اصلی را CSS انجام می‌دهد (`.line-draw` در globals.css)؛ این
 * کامپوننت فقط `data-drawn` را با دیده‌شدن می‌گذارد. بدون JS یا با حرکت کم،
 * نقشه از اول کامل است.
 */
export function DrawOnView({
  children,
  className = "",
  as: Tag = "span",
}: {
  children: React.ReactNode;
  className?: string;
  as?: "span" | "div";
}) {
  const ref = React.useRef<HTMLElement>(null);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.setAttribute("data-armed", "");
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          el.setAttribute("data-drawn", "");
          io.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag ref={ref as React.Ref<never>} className={`line-draw ${className}`}>
      {children}
    </Tag>
  );
}
