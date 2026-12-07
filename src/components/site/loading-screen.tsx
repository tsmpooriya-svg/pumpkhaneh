"use client";

import * as React from "react";

import { Scramble } from "@/components/motion/scramble";
import { AmbientBackdrop } from "@/components/ui/ambient-backdrop";
import { PK_REVEAL_RELEASE_MS, PumpkhanehGlassReveal } from "@/components/ui/liquid-glass-logo-reveal";
import { siteConfig } from "@/config/site";

/**
 * =============================================================================
 *  صفحهٔ بارگذاری اول سایت
 * =============================================================================
 *  «Liquid Glass Logo Reveal» از 21st.dev: قطره‌ای شیشه‌ای فرود می‌آید، پهن
 *  می‌شود و حرف P لوله‌ای پمپ خانه را در لبه‌اش می‌شکند، بعد رهایش می‌کند.
 *  پشتش پس‌زمینهٔ زندهٔ مسی هیرو (تیره‌تر) دیده می‌شود و زیرش نام سایت. بعد
 *  لایه با بزرگ‌شدن آرام و محوشدن، در صفحهٔ اصلی حل می‌شود.
 *
 *  چرخه عمر:
 *    ۱. سرور لایه را رندر می‌کند (بدون پرش، بدون اجرای JS دیده می‌شود)
 *    ۲. کلاینت منتظر load و document.fonts.ready می‌ماند
 *    ۳. صبر تا شیشه لوگو را رها کند (PK_REVEAL_RELEASE_MS) و کف MIN_VISIBLE_MS
 *    ۴. data-exit گذاشته می‌شود، لایه محو می‌شود و کامپوننت حذف می‌شود
 *
 *  هر نشست مرورگر فقط یک‌بار. بدون JS، انیمیشن failsafe بعد از ۸ ثانیه لایه را
 *  کنار می‌برد.
 * =============================================================================
 */

/**
 * کف زمانی نمایش. قبلاً ۲۴۰۰ بود و پرده تا ~۳.۴ ثانیه (روی گوشی کند ~۷.۵
 * ثانیه) جلوی صفحه‌ای را می‌گرفت که در ۰.۴ ثانیه آماده بود؛ همین‌قدر کافی است
 * که برای بارگذاری از کش فلش زشت دیده نشود.
 */
const MIN_VISIBLE_MS = 800;
/** باید با طول انیمیشن خروج `loader-dissolve` در globals.css یکی باشد */
const EXIT_MS = 700;

const SEEN_KEY = "pumpkhaneh-loader-seen";

function hasSeen() {
  try {
    return sessionStorage.getItem(SEEN_KEY) === "1";
  } catch {
    // حالت خصوصی مرورگر یا مسدودبودن ذخیره‌سازی — مثل «ندیده» رفتار می‌کنیم
    return false;
  }
}

function markSeen() {
  try {
    sessionStorage.setItem(SEEN_KEY, "1");
  } catch {
    /* بی‌اهمیت */
  }
}

/**
 * پیش از اولین رنگ‌آمیزی اجرا می‌شود و اگر لایه در همین نشست قبلاً دیده شده،
 * روی <html> نشان می‌گذارد تا CSS آن را از همان ابتدا مخفی کند.
 */
export const loaderGateScript = `(function(){try{if(sessionStorage.getItem("${SEEN_KEY}")==="1"){document.documentElement.setAttribute("data-loader","seen")}}catch(e){}})();`;

/** هیچ‌وقت تغییر نمی‌کند؛ خواندن یک‌باره است و نیازی به اشتراک واقعی ندارد */
const noopSubscribe = () => () => {};

export function LoadingScreen() {
  const [phase, setPhase] = React.useState<"visible" | "exiting" | "done">("visible");
  const rootRef = React.useRef<HTMLDivElement>(null);
  const revealDone = React.useRef<() => void>(() => {});

  /*
   * آیا لایه در همین نشست قبلاً دیده شده؟ با useSyncExternalStore خوانده
   * می‌شود تا HTML سرور و اولین رندر کلاینت یکی باشند (بدون hydration mismatch).
   */
  const seen = React.useSyncExternalStore(noopSubscribe, hasSeen, () => false);

  React.useEffect(() => {
    if (seen) return;
    markSeen();

    const root = rootRef.current;
    const startedAt = performance.now();
    let exitTimer = 0;
    let doneTimer = 0;
    let raf = 0;
    let cancelled = false;

    /*
     * دو سقف برای حلقه: «واقعی» (سیگنال‌های آماده‌شدن) و «زمانی» (پر شدن نرم در
     * طول MIN_VISIBLE_MS). حلقه همیشه کمترِ این دو را نشان می‌دهد؛ پس نه جلوتر
     * از صفحه می‌رود و نه وقتی صفحه زود آماده شد یک‌دفعه پر می‌شود و بیکار
     * می‌ماند.
     */
    let real = 0.5; // جاوااسکریپت آماده است
    const fillMs = MIN_VISIBLE_MS - 250;
    const tick = (now: number) => {
      const t = Math.min(1, (now - startedAt) / fillMs);
      const eased = 1 - Math.pow(1 - t, 2);
      const timed = 0.15 + 0.85 * eased;
      root?.style.setProperty("--p", Math.min(real, timed).toFixed(3));
      if (!cancelled && (t < 1 || real < 1)) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const fonts = (document.fonts?.ready ?? Promise.resolve())
      .catch(() => undefined)
      .then(() => {
        real = Math.max(real, 0.8);
      });
    const loaded =
      document.readyState === "complete"
        ? Promise.resolve()
        : new Promise<void>((r) => window.addEventListener("load", () => r(), { once: true }));

    // شیشه تا وقتی لوگو را رها نکرده پرده بالا نمی‌رود؛ اگر WebGL نبود، سقف ۲ ثانیه
    const revealed = new Promise<void>((resolve) => {
      revealDone.current = () => window.setTimeout(resolve, PK_REVEAL_RELEASE_MS + 300);
      window.setTimeout(resolve, 2000 + PK_REVEAL_RELEASE_MS);
    });

    void Promise.all([fonts, loaded, revealed]).then(() => {
      if (cancelled) return;
      real = 1;
      const remaining = Math.max(0, MIN_VISIBLE_MS - (performance.now() - startedAt));
      exitTimer = window.setTimeout(() => {
        if (cancelled) return;
        setPhase("exiting");
        doneTimer = window.setTimeout(() => {
          if (!cancelled) setPhase("done");
        }, EXIT_MS);
      }, remaining);
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [seen]);

  /*
   * قفل اسکرول فقط از سمت جاوااسکریپت اعمال می‌شود و در cleanup حتماً برمی‌گردد.
   * اگر با CSS و از سمت سرور قفل می‌شد، نبودِ JS صفحه را برای همیشه قفل می‌کرد.
   */
  React.useEffect(() => {
    if (seen || phase === "done") return;
    const previous = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    // اگر رویداد load هرگز نیاید (منبع هنگ‌کرده)، قفل اسکرول نباید برای همیشه بماند
    const release = window.setTimeout(() => {
      document.documentElement.style.overflow = previous;
    }, 9000);
    return () => {
      window.clearTimeout(release);
      document.documentElement.style.overflow = previous;
    };
  }, [seen, phase]);

  if (seen || phase === "done") return null;

  return (
    <div
      ref={rootRef}
      className="loader-root"
      data-exit={phase === "exiting"}
      style={{ "--p": 0.15 } as React.CSSProperties}
      /*
       * صفحه‌خوان‌ها این لایه را نمی‌خوانند: محتوای واقعی صفحه از قبل در DOM
       * هست. فوکوس هم به دام نمی‌افتد چون هیچ عنصر قابل فوکوسی داخلش نیست.
       */
      aria-hidden="true"
    >
      {/* همان پس‌زمینهٔ زندهٔ مسی هیرو، تیره‌تر */}
      <AmbientBackdrop contained intensity={0.85} />
      <div aria-hidden className="loader-veil" />

      <div className="loader-content">
        {/* قطرهٔ شیشه‌ای که لوگو را نشان می‌دهد (21st: Liquid Glass Logo Reveal) */}
        <PumpkhanehGlassReveal clear className="loader-glass" onStart={() => revealDone.current()} />

        <p className="font-display text-2xl font-extrabold text-[#f4f1ec]">{siteConfig.name}</p>
        <p className="mt-1.5 font-mono text-label tracking-[0.34em] text-[#8f8a84]">
          <Scramble text={siteConfig.latinName.toUpperCase()} trigger={1} />
        </p>

      </div>
    </div>
  );
}
