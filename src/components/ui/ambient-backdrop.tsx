"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { useTheme } from "@/components/theme-provider";
import { canUseWebGL } from "@/lib/shaders/can-use-webgl";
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
const MeshGradient = dynamic(() => import("@/lib/shaders/mesh-gradient").then((m) => m.MeshGradient), {
  ssr: false,
});

const PALETTE = {
  dark: ["#0b0b0c", "#3a1a0c", "#a4522a", "#151a20", "#e0915e"],
  light: ["#f4f1ec", "#f3c09a", "#e9ddd0", "#cfe0ee", "#f6dfcf"],
} as const;

/**
 * حالت‌های هم‌خانواده تا پس‌زمینه در بخش‌های مختلف تکراری نشود: همان شیدر، با رنگ،
 * زاویه، چرخش و سرعت متفاوت.
 *   copper — هیرو، سربرگ صفحه‌ها، صفحهٔ محصول و کارت‌های دعوت
 *   ember  — همان رنگ‌های مسی با چرخش و زاویهٔ دیگر
 *   steel  — مسی با یک رگهٔ آبی‌خاکستری، برای ابزار فشار آب
 *   forge  — همان رنگ‌های هیرو با چرخش بیشتر و زاویهٔ دیگر، برای پنل صفحهٔ ورود
 */
export type BackdropVariant = "copper" | "ember" | "steel" | "forge";
const VARIANTS: Record<
  BackdropVariant,
  { dark: string[]; light: string[]; distortion: number; swirl: number; speed: number; rotation: number }
> = {
  copper: { dark: [...PALETTE.dark], light: [...PALETTE.light], distortion: 0.85, swirl: 0.45, speed: 0.18, rotation: 0 },
  ember: {
    dark: ["#0b0b0c", "#3a1a0c", "#b65a2c", "#1a1210", "#e0915e"],
    light: ["#f4f1ec", "#f3c09a", "#e9ddd0", "#f6dfcf", "#fbf1ea"],
    distortion: 0.95,
    swirl: 0.75,
    speed: 0.24,
    rotation: 140,
  },
  forge: {
    dark: ["#0b0b0c", "#4a200c", "#c0622f", "#151a20", "#e9a06c"],
    light: ["#f4f1ec", "#f3c09a", "#e9ddd0", "#f6dfcf", "#efb488"],
    distortion: 0.9,
    swirl: 0.65,
    speed: 0.22,
    rotation: 60,
  },
  steel: {
    dark: ["#0b0b0c", "#3a1a0c", "#a4522a", "#1f3d54", "#e0915e"],
    light: ["#f4f1ec", "#f3c09a", "#e9ddd0", "#cfe0ee", "#f6dfcf"],
    distortion: 0.7,
    swirl: 0.3,
    speed: 0.14,
    rotation: 250,
  },
};

export function AmbientBackdrop({
  intensity = 1,
  className = "",
  contained = false,
  variant = "copper",
}: {
  variant?: BackdropVariant;
  intensity?: number;
  className?: string;
  /** به‌جای کل صفحه (fixed)، فقط پشت والدش (absolute) — مثل هیرو */
  contained?: boolean;
}) {
  const mounted = useMounted();
  const lowPerf = mounted && document.documentElement.dataset.perf === "low";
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
  const v = VARIANTS[variant];
  const colors = theme === "light" ? v.light : v.dark;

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
      {mounted && !reduce && seen && canUseWebGL() && (
        <MeshGradient
          className="absolute inset-0 size-full"
          style={{ opacity: intensity }}
          colors={colors}
          distortion={v.distortion}
          swirl={v.swirl}
          rotation={v.rotation}
          grainMixer={0.06}
          grainOverlay={0.04}
          /*
            پیش‌فرض Paper دست‌کم ۲ برابر می‌کشد (حتی روی صفحهٔ ۱x) تا ۸ میلیون پیکسل.
            این گرادیان نرم است و با رزولوشن کمتر همان دیده می‌شود، ولی GPU را
            چند برابر کمتر درگیر می‌کند؛ سیستم ضعیف بودجهٔ کمتری می‌گیرد.
          */
          minPixelRatio={1}
          maxPixelCount={lowPerf ? 640_000 : 1_400_000}
          speed={visible ? v.speed : 0}
        />
      )}
      {/* گرافیت روی شیدر تا متن روی شیشه همیشه خوانا بماند */}
      <div className="absolute inset-0 bg-[var(--bg-base)]" style={{ opacity: theme === "light" ? 0.35 : 0.45 }} />
    </div>
  );
}
