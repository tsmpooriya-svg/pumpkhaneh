"use client";

import * as React from "react";

import { Scramble } from "@/components/motion/scramble";
import { Logomark } from "@/components/ui/icons";
import { siteConfig } from "@/config/site";

/**
 * =============================================================================
 *  صفحهٔ بارگذاری اول سایت
 * =============================================================================
 *  الهام از «Preloader» (slide-up) و «Scramble Text» در 21st.dev.
 *
 *  چیزی که کاربر می‌بیند باید بی‌درنگ «در حال بارگذاری» خوانده شود:
 *    • پروانهٔ برند وسط صفحه می‌چرخد
 *    • حلقهٔ مسی دورش با پیشرفت واقعیِ آماده‌شدن صفحه پر می‌شود
 *    • زیرش نام سایت و «در حال بارگذاری…»
 *  بعد کل لایه مثل پرده بالا می‌رود و سایت پیدا می‌شود.
 *
 *  حلقه از سیگنال‌های واقعی جلوتر نمی‌رود (۵۰٪ آماده‌شدن جاوااسکریپت · ۸۰٪
 *  فونت‌ها · ۱۰۰٪ رویداد load) و در عین حال در طول کف زمانی آرام پر می‌شود.
 *  عدد درصد نمایش داده نمی‌شود، چون این‌ها مرحله‌اند نه بایت دانلودشده.
 *
 *  چرخه عمر:
 *    ۱. سرور لایه را رندر می‌کند (بدون پرش، بدون اجرای JS دیده می‌شود)
 *    ۲. کلاینت منتظر load و document.fonts.ready می‌ماند
 *    ۳. کف زمانی MIN_VISIBLE_MS رعایت می‌شود تا برای بارگذاری از کش یک فلش
 *       زشت دیده نشود
 *    ۴. data-exit گذاشته می‌شود، پرده بالا می‌رود و کامپوننت حذف می‌شود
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
/** باید با طول انیمیشن خروج `loader-curtain` در globals.css یکی باشد */
const EXIT_MS = 760;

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

    void Promise.all([fonts, loaded]).then(() => {
      if (cancelled) return;
      real = 1;
      const remaining = Math.max(300, MIN_VISIBLE_MS - (performance.now() - startedAt));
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
      <div className="loader-content">
        {/* پروانهٔ چرخان + حلقهٔ پیشرفت */}
        <div className="loader-spinner">
          <svg viewBox="0 0 120 120" className="loader-ring">
            <circle cx="60" cy="60" r="54" className="loader-ring-track" />
            <circle cx="60" cy="60" r="54" className="loader-ring-fill" pathLength={100} />
          </svg>
          <Logomark className="loader-impeller" />
        </div>

        <p className="font-display text-2xl font-extrabold text-[var(--fg-primary)]">{siteConfig.name}</p>
        <p className="mt-1.5 font-mono text-label tracking-[0.34em] text-[var(--fg-subtle)]">
          <Scramble text={siteConfig.latinName.toUpperCase()} trigger={1} />
        </p>

        <p className="loader-label">
          در حال بارگذاری
          <span className="loader-dots" aria-hidden>
            <span>.</span>
            <span>.</span>
            <span>.</span>
          </span>
        </p>
      </div>
    </div>
  );
}
