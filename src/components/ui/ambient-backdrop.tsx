"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { useTheme } from "@/components/theme-provider";
import { pal } from "@/lib/palette";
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
  // روشن، اما با جوهر مسی و آبیِ قابل‌دیدن؛ پاستل‌های نزدیک به سفید روی کاغذ
  // عملاً ناپدید می‌شوند و حرکت شیدر را از بین می‌برند.
  light: ["#efe8df", "#5f4033", "#8f5d46", "#506873", "#75503d"],
} as const;

/**
 * حالت‌های هم‌خانواده تا پس‌زمینه در بخش‌های مختلف تکراری نشود: همان شیدر، با رنگ،
 * زاویه، چرخش و سرعت متفاوت.
 *   copper — هیرو، سربرگ صفحه‌ها، صفحهٔ محصول و کارت‌های دعوت
 *   ember  — همان رنگ‌های مسی با چرخش و زاویهٔ دیگر
 *   steel  — مسی با یک رگهٔ آبی‌خاکستری، برای ابزار فشار آب
 *   forge  — همان رنگ‌های هیرو با چرخش بیشتر و زاویهٔ دیگر، برای پنل صفحهٔ ورود
 *   molten — مس مذاب: گرم‌تر و روشن‌تر از هیرو، با پیچش و سرعت بیشتر؛ در هر دو تم یکی
 *            است چون متن سفید رویش می‌نشیند (باکس پرفروش‌ها)
 */
export type BackdropVariant = "copper" | "ember" | "steel" | "forge" | "molten";
const VARIANTS: Record<
  BackdropVariant,
  { dark: string[]; light: string[]; distortion: number; swirl: number; speed: number; rotation: number }
> = {
  copper: { dark: [...PALETTE.dark], light: [...PALETTE.light], distortion: 0.85, swirl: 0.45, speed: 0.18, rotation: 0 },
  ember: {
    dark: ["#0b0b0c", "#3a1a0c", "#b65a2c", "#1a1210", "#e0915e"],
    light: ["#efe8df", "#704332", "#a0674b", "#c7afa0", "#754936"],
    distortion: 0.95,
    swirl: 0.75,
    speed: 0.24,
    rotation: 140,
  },
  forge: {
    dark: ["#0b0b0c", "#4a200c", "#c0622f", "#151a20", "#e9a06c"],
    light: ["#efe8df", "#5c3c31", "#8d5943", "#5c737c", "#a36c4b"],
    distortion: 0.9,
    swirl: 0.65,
    speed: 0.22,
    rotation: 60,
  },
  steel: {
    dark: ["#0b0b0c", "#3a1a0c", "#a4522a", "#1f3d54", "#e0915e"],
    light: ["#efe8df", "#6d5144", "#9d795f", "#506b76", "#7d5541"],
    distortion: 0.7,
    swirl: 0.3,
    speed: 0.14,
    rotation: 250,
  },
  molten: {
    dark: ["#3a1408", "#8a3a18", "#c4622f", "#4a1c0a", "#e0915e"],
    light: ["#3a1408", "#8a3a18", "#c4622f", "#4a1c0a", "#e0915e"],
    distortion: 1,
    swirl: 0.8,
    speed: 0.3,
    rotation: 200,
  },
};

/** همان حالت‌ها با پالت آبی؛ چرخش و سرعت مشترک است (src/lib/palette.ts) */
const BLUE: Record<BackdropVariant, { dark: string[]; light: string[] }> = {
  copper: {
    dark: ["#0a0d12", "#0b2142", "#1a4f9c", "#1b1a1f", "#4f90ea"],
    light: ["#e6edf5", "#40597a", "#5b80ab", "#7d7470", "#4b6c94"],
  },
  ember: {
    dark: ["#0a0d12", "#0b2142", "#2360b5", "#10151e", "#5f9ff5"],
    light: ["#e6edf5", "#3f5c82", "#5a86bb", "#a9bccf", "#436690"],
  },
  forge: {
    dark: ["#0a0d12", "#0d2a54", "#2a68bf", "#1b1a1f", "#6ba8f8"],
    light: ["#e6edf5", "#38506f", "#527cab", "#7d7470", "#5d8cc2"],
  },
  steel: {
    dark: ["#0a0d12", "#0b2142", "#1a4f9c", "#4a2a1a", "#4f90ea"],
    light: ["#e6edf5", "#4a617f", "#6b8db3", "#94705a", "#50729b"],
  },
  molten: {
    dark: ["#08193a", "#154389", "#2b6cc8", "#0a2450", "#5f9ff5"],
    light: ["#08193a", "#154389", "#2b6cc8", "#0a2450", "#5f9ff5"],
  },
};

export function AmbientBackdrop({
  intensity = 1,
  className = "",
  contained = false,
  eager = false,
  foreground = false,
  staticOnly = false,
  startAfterLoader = false,
  veil = true,
  variant = "copper",
}: {
  variant?: BackdropVariant;
  intensity?: number;
  className?: string;
  /** به‌جای کل صفحه (fixed)، فقط پشت والدش (absolute) — مثل هیرو */
  contained?: boolean;
  /** برای پس‌زمینهٔ اصلی هیرو، قبل از callback ناظر هم شیدر را آماده می‌کند. */
  eager?: boolean;
  /** لایه را بالاتر از background والد می‌آورد، بدون پوشاندن محتوای z-indexدار. */
  foreground?: boolean;
  /** فقط فریم تصویری را نشان می‌دهد؛ مناسب لودر تا هیچ شیدر سنگینی اجرا نشود. */
  staticOnly?: boolean;
  /** اجرای شیدر را تا پایان لودر نگه می‌دارد و با یک event قطعی شروع می‌کند. */
  startAfterLoader?: boolean;
  /** لایهٔ خوانایی روی شیدر؛ برای فریم ثابت لودر خاموش می‌شود تا تصویر دقیقاً دست‌نخورده دیده شود. */
  veil?: boolean;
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
  const [seen, setSeen] = React.useState(!contained || eager);
  const [visible, setVisible] = React.useState(!contained || eager);
  const [shaderMounted, setShaderMounted] = React.useState(false);
  const [shaderVisible, setShaderVisible] = React.useState(false);

  /*
   * قبلاً اینجا با MutationObserver منتظر حذف loader می‌ماندیم. اما ساخت canvas
   * و تغییرات داخلی خودِ ShaderMount هم mutation هستند و ناظر می‌توانست زمان
   * mount را پشت سر هم عقب بیندازد؛ در عمل پس‌زمینه با اسکرول یا resize ظاهر می‌شد.
   * هیرو و لودر هر دو fallback قابل‌دیدن دارند، پس mount شیدر را قطعی و زمان‌دار
   * می‌کنیم تا به هیچ رویداد اسکرولی وابسته نباشد.
   */
  React.useEffect(() => {
    let revealFrame = 0;
    let revealTimer = 0;
    let cancelled = false;
    let enableTimer = 0;
    let fallbackTimer = 0;

    const mountShader = () => {
      window.clearTimeout(enableTimer);
      window.clearTimeout(fallbackTimer);
      enableTimer = window.setTimeout(() => {
        if (cancelled) return;
        setShaderMounted(true);
        revealFrame = window.requestAnimationFrame(() => {
          revealTimer = window.setTimeout(() => {
            if (!cancelled) setShaderVisible(true);
          }, 220);
        });
      }, eager ? 0 : 140);
    };

    if (!staticOnly && (!startAfterLoader || !document.querySelector(".loader-root"))) {
      mountShader();
    } else if (!staticOnly) {
      window.addEventListener("pk:loader-done", mountShader, { once: true });
      fallbackTimer = window.setTimeout(mountShader, 8000);
    }

    return () => {
      if (cancelled) return;
      cancelled = true;
      window.clearTimeout(enableTimer);
      window.clearTimeout(fallbackTimer);
      window.clearTimeout(revealTimer);
      window.cancelAnimationFrame(revealFrame);
      window.removeEventListener("pk:loader-done", mountShader);
    };
  }, [eager, startAfterLoader, staticOnly]);
  React.useEffect(() => {
    const el = ref.current;
    if (!contained || eager || !el) return;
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
  }, [contained, eager]);
  const reduce = mounted && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const v = VARIANTS[variant];
  const tones = pal<{ dark: string[]; light: string[] }>(v, BLUE[variant]);
  const colors = theme === "light" ? tones.light : tones.dark;
  const scene = `/images/backgrounds/ambient-${pal("copper", "blue")}-${theme === "light" && variant !== "molten" ? "light" : "dark"}.png`;

  return (
    <div
      ref={ref}
      aria-hidden
      className={`pointer-events-none ${contained ? "absolute" : "fixed"} inset-0 ${foreground ? "z-0" : "-z-10"} overflow-hidden ${className}`}
    >
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${scene})` }}
      />
      {mounted && !reduce && seen && shaderMounted && canUseWebGL() && (
        <div
          className="absolute inset-0 transition-opacity duration-[800ms] [transition-timing-function:var(--ease-out-quint)]"
          style={{ opacity: shaderVisible ? intensity : 0 }}
        >
          <MeshGradient
            className="absolute inset-0 size-full"
            style={{ filter: theme === "light" && variant !== "molten" ? "saturate(1.18) contrast(1.08)" : undefined }}
            colors={colors}
            distortion={v.distortion}
            swirl={v.swirl}
            rotation={v.rotation}
            frame={0}
            grainMixer={0.06}
            grainOverlay={0.04}
            /* رزولوشن پایین‌تر همان گرادیان نرم را نگه می‌دارد اما فشار GPU را کم می‌کند. */
            minPixelRatio={1}
            maxPixelCount={lowPerf ? 480_000 : 900_000}
            speed={visible ? v.speed : 0}
          />
        </div>
      )}
      {/* پردهٔ زمینه برای حفظ خوانایی متن، بدون خفه‌کردن شیدر */}
      {/* Light mode needs a real readability veil: the shader can still drift
          through warm mid-tones that erase dark copy on individual frames. */}
      {veil && <div className="absolute inset-0 bg-[var(--bg-base)]" style={{ opacity: theme === "light" ? 0.4 : 0.45 }} />}
    </div>
  );
}
