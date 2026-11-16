"use client";

import * as React from "react";

/**
 * =============================================================================
 *  ورود سینمایی هیرو
 * =============================================================================
 *  الهام از «Text Reveal»، «Vertical Cut Reveal» و «Hero Section» (staggered
 *  reveal) در 21st.dev.
 *
 *    ۱. پرسش اول («از پمپ آب می‌چکه؟») درشت وسط صفحه ظاهر می‌شود، کمی
 *       می‌ماند و با محو و بالا رفتن کنار می‌رود («Hero Shutter Text» /
 *       «Text Cycle» در 21st.dev)
 *    ۲. پرسش دوم («پمپ خوابیده؟») جایش می‌آید، مکث می‌کند و بعد به جای
 *       خودش در ستون متن می‌لغزد و کوچک می‌شود
 *    ۳. پاسخ («قطعه‌اش همین‌جاست») از بالا به پایین زیرش باز می‌شود
 *    ۴. پروانهٔ مسی از وسط صفحه، چرخان، به جای خودش پرواز می‌کند
 *    ۵. بقیه (توضیح، جستجو، ریل گروه‌ها) پله‌پله بالا می‌آیند
 *
 *  همه‌چیز با Web Animations روی عناصری که سرور رندر کرده انجام می‌شود (روش
 *  FLIP: جای نهایی اندازه گرفته می‌شود و از جای شروع به آن می‌رسد).
 *  • هر نشست مرورگر فقط یک‌بار؛ بازدیدهای بعدی مستقیم حالت نهایی را می‌بینند
 *  • با «کاهش حرکت» اجرا نمی‌شود
 *  • اگر لایهٔ بارگذاری اول سایت باز است، صبر می‌کند تا کنار برود
 *  • بدون جاوااسکریپت، CSS بعد از چند ثانیه همه‌چیز را آشکار می‌کند
 * =============================================================================
 */

const SEEN_KEY = "pk-hero-intro";

/** پیش از رنگ‌آمیزی: اگر در این نشست دیده شده، از همان اول نهایی نشان بده */
export const heroIntroGateScript = `(function(){try{if(sessionStorage.getItem("${SEEN_KEY}")==="1"||matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.setAttribute("data-hero-seen","")}}catch(e){document.documentElement.setAttribute("data-hero-seen","")}})();`;

function waitForLoader(): Promise<void> {
  return new Promise((resolve) => {
    if (!document.querySelector(".loader-root")) return resolve();
    const mo = new MutationObserver(() => {
      if (!document.querySelector(".loader-root")) {
        mo.disconnect();
        resolve();
      }
    });
    mo.observe(document.body, { childList: true, subtree: true });
    window.setTimeout(() => {
      mo.disconnect();
      resolve();
    }, 6000);
  });
}

const EXPO = "cubic-bezier(0.16, 1, 0.3, 1)";
const SOFT = "cubic-bezier(0.65, 0, 0.35, 1)";

export function HeroIntro() {
  const markerRef = React.useRef<HTMLSpanElement>(null);

  React.useEffect(() => {
    const section = markerRef.current?.closest("section");
    if (!section) return;
    const finish = () => {
      section.removeAttribute("data-hero-pending");
      (window as unknown as { __pkHeroDone?: boolean }).__pkHeroDone = true;
      window.dispatchEvent(new Event("pk:hero-intro-done"));
    };

    if (document.documentElement.hasAttribute("data-hero-seen")) {
      finish();
      return;
    }

    let cancelled = false;
    const animations: Animation[] = [];

    void waitForLoader().then(() => {
      if (cancelled) return;
      const q = section.querySelector<HTMLElement>('[data-hero="q"]');
      const a = section.querySelector<HTMLElement>('[data-hero="a"]');
      const visual = section.querySelector<HTMLElement>('[data-hero="visual"]');
      const rest = [...section.querySelectorAll<HTMLElement>('[data-hero="rest"]')];
      if (!q || !a || !visual) return finish();

      // مرکز بخش دیده‌شدهٔ هیرو
      const sr = section.getBoundingClientRect();
      const visibleBottom = Math.min(sr.bottom, window.innerHeight);
      const cx = sr.left + sr.width / 2;
      const cy = sr.top + (visibleBottom - sr.top) / 2;

      const qr = q.getBoundingClientRect();
      const qdx = cx - (qr.left + qr.width / 2);
      const qdy = cy - (qr.top + qr.height / 2);
      const qs = Math.min(1.55, (sr.width * 0.86) / Math.max(qr.width, 1));
      const qFrom = `translate(${qdx}px, ${qdy}px) scale(${qs})`;

      /*
       * پرسش اول: یک کپی موقت از سطر پرسش با همان قلم، وسط هیرو. فقط برای
       * چشم است (aria-hidden) و بعد از انیمیشن حذف می‌شود.
       */
      const first = q.dataset.heroFirst;
      let OFFSET = 0;
      if (first) {
        OFFSET = 1650;
        const ghost = document.createElement("span");
        ghost.textContent = first;
        ghost.setAttribute("aria-hidden", "true");
        ghost.className = "hero-ghost";
        const h1 = q.closest("h1");
        if (h1) {
          // قلم را صریح کپی می‌کنیم؛ shorthand «font» در بعضی مرورگرها خالی برمی‌گردد
          const cs = getComputedStyle(h1);
          ghost.style.fontFamily = cs.fontFamily;
          ghost.style.fontSize = cs.fontSize;
          ghost.style.fontWeight = cs.fontWeight;
          ghost.style.lineHeight = cs.lineHeight;
          ghost.style.letterSpacing = cs.letterSpacing;
        }
        ghost.style.left = `${cx - sr.left}px`;
        ghost.style.top = `${cy - sr.top}px`;
        section.appendChild(ghost);
        const center = `translate(-50%, -50%) scale(${qs})`;
        const g = ghost.animate(
          [
            { opacity: 0, transform: `translate(-50%, -20%) scale(${qs})`, filter: "blur(16px)", easing: EXPO },
            { opacity: 1, transform: center, filter: "blur(0px)", offset: 0.32, easing: "linear" },
            { opacity: 1, transform: center, filter: "blur(0px)", offset: 0.74, easing: SOFT },
            { opacity: 0, transform: `translate(-50%, -85%) scale(${qs * 0.92})`, filter: "blur(12px)" },
          ],
          { duration: 1900, fill: "both" },
        );
        animations.push(g);
        void g.finished.then(() => ghost.remove()).catch(() => ghost.remove());
      }

      const vr = visual.getBoundingClientRect();
      const vdx = cx - (vr.left + vr.width / 2);
      const vdy = cy - (vr.top + vr.height / 2) + qr.height * 1.4;

      // حالا که اندازه‌ها گرفته شد، پنهان‌سازی CSS برداشته و حالت شروع با
      // fill: "backwards" هر انیمیشن نگه داشته می‌شود
      const run = (el: Element, frames: Keyframe[], opts: KeyframeAnimationOptions) => {
        const anim = el.animate(frames, { fill: "backwards", ...opts });
        animations.push(anim);
        return anim;
      };

      run(
        q,
        [
          { opacity: 0, transform: qFrom, filter: "blur(16px)", easing: EXPO },
          { opacity: 1, transform: qFrom, filter: "blur(0px)", offset: 0.3, easing: "linear" },
          { opacity: 1, transform: qFrom, filter: "blur(0px)", offset: 0.55, easing: SOFT },
          { opacity: 1, transform: "none", filter: "blur(0px)" },
        ],
        { duration: 2200, delay: OFFSET },
      );

      run(
        a,
        [
          { opacity: 0, clipPath: "inset(0 0 100% 0)", transform: "translateY(0.35em)" },
          { opacity: 1, clipPath: "inset(0 0 0% 0)", transform: "none" },
        ],
        { duration: 900, delay: OFFSET + 1900, easing: EXPO },
      );

      run(
        visual,
        [
          { opacity: 0, transform: `translate(${vdx}px, ${vdy}px) scale(0.22) rotate(-240deg)`, filter: "blur(12px)" },
          { opacity: 1, offset: 0.25, filter: "blur(0px)" },
          { opacity: 1, transform: "none", filter: "blur(0px)" },
        ],
        { duration: 1500, delay: OFFSET + 1500, easing: EXPO },
      );

      rest.forEach((el, i) =>
        run(
          el,
          [
            { opacity: 0, transform: "translateY(18px)", filter: "blur(6px)" },
            { opacity: 1, transform: "none", filter: "blur(0px)" },
          ],
          { duration: 800, delay: OFFSET + 2500 + i * 110, easing: EXPO },
        ),
      );

      section.removeAttribute("data-hero-pending");
      Promise.all(animations.map((x) => x.finished))
        .catch(() => undefined)
        .then(() => {
          try {
            sessionStorage.setItem(SEEN_KEY, "1");
          } catch {
            /* حالت خصوصی */
          }
          finish();
        });
    });

    return () => {
      cancelled = true;
      animations.forEach((x) => x.cancel());
    };
  }, []);

  return <span ref={markerRef} hidden />;
}
