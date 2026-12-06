"use client";

import dynamic from "next/dynamic";

import { useMounted } from "@/lib/use-mounted";

/**
 * نیمهٔ تصویری صفحهٔ ورود — از 21st.dev «Auth Section 1» (solaceui/auth-section-1):
 * پنل دانه‌دار گرادیانی کنار فرم. همان GrainGradient از Paper Shaders، با رنگ‌های
 * مس مذاب سایت به‌جای نارنجی اصلی.
 *
 * تا WebGL آماده شود (و برای «کاهش حرکت») گرادیان CSS ثابت با همان رنگ‌ها می‌ماند.
 */
const GrainGradient = dynamic(() => import("@paper-design/shaders-react").then((m) => m.GrainGradient), {
  ssr: false,
});

const COLORS = ["#e0915e", "#b65a2c", "#5a2810"];

export function AuthPanel() {
  const mounted = useMounted();
  const reduced =
    mounted && typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  return (
    <div className="relative hidden overflow-hidden bg-[#0b0b0c] lg:block">
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(60% 55% at 85% 10%, #b65a2c 0%, transparent 70%), radial-gradient(55% 50% at 10% 95%, #a4522a 0%, transparent 70%)",
        }}
        aria-hidden
      />
      {mounted && (
        <GrainGradient
          className="absolute inset-0"
          style={{ width: "100%", height: "100%" }}
          colorBack="#0b0b0c"
          colors={COLORS}
          softness={0.7}
          intensity={0.35}
          noise={0.45}
          shape="corners"
          speed={reduced ? 0 : 0.6}
        />
      )}

      <div className="relative flex h-full flex-col justify-between p-10 xl:p-12">
        <p className="font-display text-4xl font-bold leading-[1.35] text-white xl:text-5xl xl:leading-[1.3]">
          قطعه رو پیدا کن،
          <br />
          پیگیریش با ما.
        </p>

        <ul className="space-y-2.5">
          {["همهٔ استعلام‌ها و سفارش‌ها با یه شماره", "قیمتی که کارشناس داده همیشه جلوی چشمتون", "آدرس مغازه یه بار، برای همیشه"].map(
            (line) => (
              <li
                key={line}
                className="flex w-fit items-center gap-3 rounded-lg border border-white/15 bg-black/35 px-4 py-2.5 text-sm text-white/90 backdrop-blur-md"
              >
                <svg viewBox="0 0 16 16" className="size-4 shrink-0 text-[#e0915e]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                  <path d="m3.5 8.5 3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {line}
              </li>
            ),
          )}
        </ul>
      </div>
    </div>
  );
}
