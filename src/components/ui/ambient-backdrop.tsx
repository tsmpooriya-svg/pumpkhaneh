"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { useTheme } from "@/components/theme-provider";
import { useMounted } from "@/lib/use-mounted";

/**
 * پس‌زمینهٔ زندهٔ پشت شیشه‌ها — «Mesh drift» از Shader Builder در 21st.dev
 * (بر پایهٔ MeshGradient از Paper Shaders، Apache-2.0).
 *
 * شیشهٔ مایع بدون چیزی پشتش دیده نمی‌شود؛ این لایه همان «چیز» است: مس
 * گداخته و گرافیت که خیلی آرام جابه‌جا می‌شوند. ثابت و پشت همه‌چیز است.
 *
 * تا آماده‌شدن WebGL، و برای «کاهش حرکت»، یک گرادیان CSS ثابت با همان رنگ‌ها
 * نمایش داده می‌شود.
 */
const MeshGradient = dynamic(() => import("@paper-design/shaders-react").then((m) => m.MeshGradient), {
  ssr: false,
});

const PALETTE = {
  dark: ["#0b0b0c", "#3a1a0c", "#a4522a", "#151a20", "#e0915e"],
  light: ["#f4f1ec", "#f3c09a", "#e9ddd0", "#cfe0ee", "#f6dfcf"],
} as const;

export function AmbientBackdrop({
  intensity = 1,
  className = "",
  contained = false,
}: {
  intensity?: number;
  className?: string;
  /** به‌جای کل صفحه (fixed)، فقط پشت والدش (absolute) — مثل هیرو */
  contained?: boolean;
}) {
  const mounted = useMounted();
  const { theme } = useTheme();
  const ref = React.useRef<HTMLDivElement>(null);
  /*
   * نسخهٔ contained (هیرو، سربرگ صفحه‌ها، کارت خبرنامه) فقط وقتی نزدیک دید است شیدر
   * را می‌سازد و بیرون از دید متوقفش می‌کند؛ چند نمونه در یک صفحه GPU را بی‌دلیل
   * مشغول نمی‌کنند. نسخهٔ fixed همیشه دیده می‌شود.
   */
  const [seen, setSeen] = React.useState(!contained);
  const [visible, setVisible] = React.useState(!contained);
  React.useEffect(() => {
    const el = ref.current;
    if (!contained || !el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        const on = entry?.isIntersecting ?? true;
        setVisible(on);
        if (on) setSeen(true);
      },
      { rootMargin: "200px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [contained]);
  const reduce = mounted && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const colors = [...PALETTE[theme === "light" ? "light" : "dark"]];

  return (
    <div ref={ref} aria-hidden className={`pointer-events-none ${contained ? "absolute" : "fixed"} inset-0 -z-10 overflow-hidden ${className}`}>
      <div
        className="absolute inset-0"
        style={{
          background:
            theme === "light"
              ? "radial-gradient(60% 50% at 20% 10%, #f3c09a55, transparent), radial-gradient(50% 50% at 90% 80%, #cfe0ee88, transparent), #f4f1ec"
              : "radial-gradient(60% 50% at 20% 10%, #a4522a44, transparent), radial-gradient(50% 50% at 90% 80%, #1c2a3666, transparent), #0b0b0c",
        }}
      />
      {mounted && !reduce && seen && (
        <MeshGradient
          className="absolute inset-0 size-full"
          style={{ opacity: intensity }}
          colors={colors}
          distortion={0.85}
          swirl={0.45}
          grainMixer={0.06}
          grainOverlay={0.04}
          speed={visible ? 0.18 : 0}
        />
      )}
      {/* گرافیت روی شیدر تا متن روی شیشه همیشه خوانا بماند */}
      <div className="absolute inset-0 bg-[var(--bg-base)]" style={{ opacity: theme === "light" ? 0.35 : 0.45 }} />
    </div>
  );
}
