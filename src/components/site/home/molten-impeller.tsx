"use client";

import * as React from "react";
import dynamic from "next/dynamic";

import { useMounted } from "@/lib/use-mounted";

/**
 * الکتروپمپ مس مذاب — لحظهٔ اصلی صفحه (قبلاً پروانهٔ پمپ بود؛ همان شیدر و رنگ).
 *
 * شیدر Liquid Metal از Paper Shaders (Apache-2.0)، همان چیزی که کامپوننت‌های
 * «Liquid Metal» در 21st.dev رویش ساخته شده‌اند، روی سیلوئت یک الکتروپمپ.
 *
 * چرا ShaderMount به‌جای کامپوننت آمادهٔ LiquidMetal؟
 *   LiquidMetal هر بار تصویر را در مرورگر بیننده «پیش‌پردازش» می‌کند (حل
 *   معادلهٔ پواسون روی رشتهٔ اصلی). این کار صفحه را چند صد میلی‌ثانیه
 *   فریز می‌کرد و پروانه بعدش یک‌دفعه ظاهر می‌شد. حالا همان خروجی یک‌بار
 *   ساخته و در public/images/hero/electropump-processed.webp ذخیره شده است و
 *   مستقیم به شیدر داده می‌شود؛ هیچ محاسبهٔ سنگینی در مرورگر اجرا نمی‌شود.
 *
 *   اگر سیلوئت (electropump-mask.svg) عوض شد، فایل پردازش‌شده را با
 *   toProcessedLiquidMetal از @paper-design/shaders دوباره بسازید.
 *
 * تا آماده‌شدن تصویر و WebGL (و برای «کاهش حرکت» یا مرورگر بدون WebGL)،
 * همان سیلوئت با گرادیان مسی ثابت نمایش داده می‌شود.
 */
const ShaderMount = dynamic(() => import("@/lib/shaders/liquid-metal").then((m) => m.ShaderMount), {
  ssr: false,
});

const MASK = "/images/hero/electropump-mask.svg";
const PROCESSED = "/images/hero/electropump-processed.webp";

let webglSupport: boolean | null = null;
function canUseWebGL() {
  if (webglSupport !== null) return webglSupport;
  try {
    const c = document.createElement("canvas");
    webglSupport = Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    webglSupport = false;
  }
  return webglSupport;
}

/** شیدر و ثابت‌هایش یک‌بار برای کل صفحه، و جدا از کد اولیهٔ صفحه بار می‌شوند */
type ShaderBits = {
  fragmentShader: string;
  uniforms: Record<string, number | boolean | number[]>;
};
let shaderBits: Promise<ShaderBits> | null = null;
function loadShaderBits() {
  shaderBits ??= import("@/lib/shaders/liquid-metal").then((m) => ({
    fragmentShader: m.liquidMetalFragmentShader,
    uniforms: {
      u_colorBack: m.getShaderColorFromString("#00000000"),
      u_colorTint: m.getShaderColorFromString("#f2a272"),
      u_repetition: 3,
      u_softness: 0.3,
      u_shiftRed: 0.22,
      u_shiftBlue: 0.12,
      u_distortion: 0.08,
      u_contour: 0.5,
      u_angle: 64,
      u_isImage: true,
      u_shape: m.LiquidMetalShapes.none,
      u_fit: m.ShaderFitOptions.contain,
      u_scale: 0.82,
      u_rotation: 0,
      u_offsetX: 0,
      u_offsetY: 0,
      u_originX: 0.5,
      u_originY: 0.5,
      u_worldWidth: 0,
      u_worldHeight: 0,
    },
  }));
  return shaderBits;
}

export function MoltenImpeller({ className = "" }: { className?: string }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const mounted = useMounted();
  const lowPerf = mounted && document.documentElement.dataset.perf === "low";
  const live =
    mounted && canUseWebGL() && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [visible, setVisible] = React.useState(true);
  const [assets, setAssets] = React.useState<{ bits: ShaderBits; image: HTMLImageElement } | null>(null);

  // تصویر پردازش‌شده و شیدر را بار می‌کند؛ تا decode کامل نشده، لایهٔ ثابت می‌ماند
  React.useEffect(() => {
    if (!live) return;
    let cancelled = false;
    const image = new Image();
    image.src = PROCESSED;
    void Promise.all([loadShaderBits(), image.decode()])
      .then(([bits]) => {
        if (!cancelled) setAssets({ bits, image });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [live]);

  // شیدر بیرون از دید متوقف می‌شود تا GPU و باتری بی‌دلیل مصرف نشود
  React.useEffect(() => {
    const el = ref.current;
    if (!live || !el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry?.isIntersecting ?? true), {
      rootMargin: "120px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, [live]);

  // تا پایان ورود هیرو روی همان فریم روشن می‌ماند تا مس با چهرهٔ تمیزش پر شود
  const [introDone, setIntroDone] = React.useState(false);
  React.useEffect(() => {
    const done = () => setIntroDone(true);
    if ((window as unknown as { __pkHeroDone?: boolean }).__pkHeroDone) done();
    window.addEventListener("pk:hero-intro-done", done);
    return () => window.removeEventListener("pk:hero-intro-done", done);
  }, []);

  const ready = Boolean(assets);
  // یک شیء پایدار تا ShaderMount با هر رندر تصویر را دوباره بارگذاری نکند
  const uniforms = React.useMemo(
    () => (assets ? { ...assets.bits.uniforms, u_image: assets.image } : null),
    [assets],
  );

  return (
    <div ref={ref} className={className || "relative"} data-hero-pump aria-hidden>
      {/* ثابت: هم fallback و هم لایهٔ زیر شیدر تا آماده‌شدن */}
      <div
        className={`absolute inset-[9%] transition-opacity duration-700 ${ready ? "opacity-0" : "opacity-90"}`}
        style={{
          WebkitMaskImage: `url(${MASK})`,
          maskImage: `url(${MASK})`,
          WebkitMaskSize: "contain",
          maskSize: "contain",
          WebkitMaskRepeat: "no-repeat",
          maskRepeat: "no-repeat",
          WebkitMaskPosition: "center",
          maskPosition: "center",
          background:
            "conic-gradient(from 210deg, #6b341a, #f3c09a 18%, #a4522a 34%, #fbe3cf 52%, #8a4321 68%, #eaa577 84%, #6b341a)",
        }}
      />
      {assets && uniforms && (
        <ShaderMount
          className="anim-fade-in absolute inset-0 size-full"
          fragmentShader={assets.bits.fragmentShader}
          uniforms={uniforms}
          mipmaps={["u_image"]}
          speed={visible && introDone ? 0.6 : 0}
          // از لحظهٔ روشن و تمیز چرخه شروع کن؛ فریم صفر مسِ تیرهٔ لکه‌دار است
          frame={2600}
          // سیستم ضعیف: ۱x به‌جای ۲x (لبه‌ها روی صفحهٔ معمولی همان دیده می‌شوند)
          minPixelRatio={lowPerf ? 1 : 2}
        />
      )}
    </div>
  );
}
