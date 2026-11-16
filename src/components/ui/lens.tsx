"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * =============================================================================
 *  ذره‌بین روی عکس
 * =============================================================================
 *  برگرفته از «Lens» در 21st.dev (manuarora700 / Aceternity): محتوا دو بار
 *  کشیده می‌شود و نسخهٔ دوم، بزرگ‌شده، فقط داخل یک دایره دور نشانگر دیده
 *  می‌شود. پس هر چیزی را بزرگ می‌کند، نه فقط <img> — قاب نقشه‌کشی و سایه هم
 *  با عکس بزرگ می‌شوند.
 *
 *  تفاوت با نسخهٔ اصلی:
 *    • بدون framer-motion و بدون state: جای نشانگر فقط در متغیرهای CSS
 *      (--lx, --ly) نوشته می‌شود، پس حرکت ذره‌بین هیچ رندر ری‌اکتی نمی‌سازد.
 *    • عدسی شیشهٔ مایع (ایدهٔ «Liquid Glass» همان نویسنده): دایرهٔ ساده با
 *      لبهٔ شکست‌دهنده، درخشش و پراش رنگی؛ بدون خط نشانه‌گیر.
 *    • فقط با ماوس. روی لمسی «هاور» معنا ندارد و انگشت زیرش را می‌پوشاند.
 *    • نسخهٔ دوم برای صفحه‌خوان و کلید Tab پنهان است (inert).
 * =============================================================================
 */
export function Lens({
  children,
  zoom = 1.8,
  size = 150,
  className,
}: {
  children: React.ReactNode;
  /** چند برابر بزرگ شود */
  zoom?: number;
  /** قطر ذره‌بین به پیکسل */
  size?: number;
  className?: string;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const alpha = React.useRef<{ src: string; w: number; h: number; data: Uint8ClampedArray | null } | null>(null);

  /**
   * آیا نشانگر روی خودِ محصول است؟
   *
   * ذره‌بین روی حاشیهٔ قاب روشن نمی‌شود. اول جایی که عکس واقعاً کشیده شده
   * پیدا می‌شود — بدون padding و بدون فضای خالی‌ای که object-contain دور عکس
   * می‌گذارد. بعد اگر عکس بی‌پس‌زمینه است، شفافیتِ همان نقطه از یک نسخهٔ
   * کوچکِ عکس روی بوم خوانده می‌شود، تا فضای شفاف دور پمپ و لای کابل‌ها هم
   * حساب نشود. عکسی که پس‌زمینه دارد فقط با کادر خودش سنجیده می‌شود.
   */
  const overSubject = (el: HTMLElement, x: number, y: number) => {
    const img = el.querySelector<HTMLImageElement>(":scope > * img, :scope > img");
    if (!img) return true;

    const box = img.getBoundingClientRect();
    const cs = getComputedStyle(img);
    // عکس ممکن است با کارت بزرگ شده باشد (بیرون‌زدن محصول)؛ padding هم با آن بزرگ می‌شود
    const k = img.offsetWidth ? box.width / img.offsetWidth : 1;
    const left = box.left + parseFloat(cs.paddingLeft) * k;
    const top = box.top + parseFloat(cs.paddingTop) * k;
    const cw = box.width - (parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight)) * k;
    const ch = box.height - (parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom)) * k;
    if (cw <= 0 || ch <= 0) return false;
    // عکس هنوز بار نشده: اندازهٔ واقعی‌اش را نداریم، پس دست‌کم حاشیهٔ قاب حساب نشود
    if (!img.naturalWidth) return x >= left && x <= left + cw && y >= top && y <= top + ch;

    // object-contain: عکس داخل جعبهٔ محتوا وسط‌چین با حفظ نسبت
    const fit = cs.objectFit === "cover" ? Math.max : Math.min;
    const s = fit(cw / img.naturalWidth, ch / img.naturalHeight);
    const dw = img.naturalWidth * s;
    const dh = img.naturalHeight * s;
    const dx = left + (cw - dw) / 2;
    const dy = top + (ch - dh) / 2;
    const u = (x - dx) / dw;
    const v = (y - dy) / dh;
    if (u < 0 || u > 1 || v < 0 || v > 1) return false;

    // شفافیت فقط برای عکس بی‌پس‌زمینه معنا دارد
    if (!img.closest("[data-pop]") && !img.closest('[data-fit="alpha"]')) return true;
    const src = img.currentSrc || img.src;
    if (alpha.current?.src !== src) {
      alpha.current = { src, w: 0, h: 0, data: null };
      const probe = new Image();
      probe.decoding = "async";
      probe.onload = () => {
        const w = 96;
        const h = Math.max(1, Math.round((96 * probe.naturalHeight) / probe.naturalWidth));
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const g = c.getContext("2d", { willReadFrequently: true });
        if (!g || alpha.current?.src !== src) return;
        g.drawImage(probe, 0, 0, w, h);
        try {
          alpha.current = { src, w, h, data: g.getImageData(0, 0, w, h).data };
        } catch {
          alpha.current = { src, w: 0, h: 0, data: null };
        }
      };
      probe.src = src;
    }
    const a = alpha.current;
    if (!a?.data) return true; // تا بوم آماده شود، کادر عکس کافی است
    // همسایگی ۳×۳ تا روی لبه‌های نازک چشمک نزند
    const px = Math.min(a.w - 1, Math.floor(u * a.w));
    const py = Math.min(a.h - 1, Math.floor(v * a.h));
    for (let oy = -1; oy <= 1; oy += 1) {
      for (let ox = -1; ox <= 1; ox += 1) {
        const qx = px + ox;
        const qy = py + oy;
        if (qx < 0 || qy < 0 || qx >= a.w || qy >= a.h) continue;
        if (a.data[(qy * a.w + qx) * 4 + 3]! > 40) return true;
      }
    }
    return false;
  };

  const place = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse") return;
    if (!overSubject(el, e.clientX, e.clientY)) {
      el.removeAttribute("data-lens");
      return;
    }
    const r = el.getBoundingClientRect();
    el.style.setProperty("--lx", `${e.clientX - r.left}px`);
    el.style.setProperty("--ly", `${e.clientY - r.top}px`);
    el.setAttribute("data-lens", "on");
  };

  return (
    <div
      ref={ref}
      className={cn("lens relative", className)}
      style={{ "--lens-r": `${size / 2}px`, "--lens-z": zoom } as React.CSSProperties}
      onPointerEnter={place}
      onPointerMove={place}
      onPointerLeave={() => ref.current?.removeAttribute("data-lens")}
    >
      {children}

      <div className="lens-layer" aria-hidden inert>
        <div className="lens-zoom">{children}</div>
      </div>

      <span className="lens-ring" aria-hidden />
    </div>
  );
}
