"use client";

import * as React from "react";

/**
 * متنی که از نویز به مقدار واقعی «رمزگشایی» می‌شود — الهام از «Scramble Text»
 * در 21st.dev. برای کدهای فنی (SKU) استفاده می‌شود، چون همان‌جا حس صفحهٔ
 * مشخصات فنی را تقویت می‌کند و جای دیگری به کار نمی‌رود.
 *
 * - روی سرور و اولین رندر، متن واقعی است (بدون hydration mismatch).
 * - با `trigger` (مثلاً هاور کارت والد) یک بار اجرا می‌شود.
 * - صفحه‌خوان همیشه متن واقعی را از span مخفیِ بصری می‌خواند.
 */
const GLYPHS = "ABCDEFGHJKLMNPRSTUVWXYZ0123456789-/";

export function Scramble({
  text,
  className,
  trigger = 0,
}: {
  text: string;
  className?: string;
  /** هر بار این عدد عوض شود، انیمیشن دوباره اجرا می‌شود */
  trigger?: number;
}) {
  const [out, setOut] = React.useState(text);

  React.useEffect(() => {
    if (trigger === 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let raf = 0;
    const total = text.length * 3 + 6;
    const tick = () => {
      frame += 1;
      const settled = Math.floor((frame / total) * text.length);
      setOut(
        text
          .split("")
          .map((ch, i) => (i < settled || ch === " " ? ch : GLYPHS[(i * 7 + frame * 3) % GLYPHS.length]))
          .join(""),
      );
      if (frame < total) raf = requestAnimationFrame(tick);
      else setOut(text);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text, trigger]);

  return (
    /*
      aria-label روی span بی‌نقش مجاز نیست و صفحه‌خوان‌ها نادیده‌اش می‌گیرند؛
      متن واقعی به‌جایش در یک span مخفیِ بصری می‌آید.
    */
    <span className={className} dir="ltr">
      <span className="sr-only">{text}</span>
      <span aria-hidden>{out}</span>
    </span>
  );
}
