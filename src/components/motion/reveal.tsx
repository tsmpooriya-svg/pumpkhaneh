"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

type RevealVariant = "up" | "left" | "right" | "scale" | "blur";

export type RevealProps = {
  children: React.ReactNode;
  variant?: RevealVariant;
  /** تأخیر بر حسب میلی‌ثانیه — برای ساخت پلکان */
  delay?: number;
  className?: string;
  as?: "div" | "section" | "li" | "article" | "header" | "aside";
  /** یک بار اجرا شود یا با هر بار ورود به viewport تکرار شود */
  once?: boolean;
  threshold?: number;
};

/**
 * ظاهرشدن با اسکرول.
 *
 * پیاده‌سازی با IntersectionObserver + کلاس CSS انجام می‌شود، نه با کتابخانه
 * انیمیشن؛ نتیجه صفر بایت JS اضافه در باندل و اجرای انیمیشن روی compositor
 * است. حالت اولیه در globals.css تعریف شده تا محتوا پیش از هیدریشن هم
 * جای درست خود را داشته باشد (بدون پرش layout).
 */
export function Reveal({
  children,
  variant = "up",
  delay = 0,
  className,
  as: Tag = "div",
  once = true,
  threshold = 0.15,
}: RevealProps) {
  const ref = React.useRef<HTMLElement>(null);
  /*
   * وضعیت «دیده‌شده» در state ری‌اکت نگه داشته می‌شود، نه با classList دستی.
   * قبلاً کلاس is-revealed مستقیم روی DOM می‌نشست؛ هر بار که className این
   * عنصر در رندر بعدی عوض می‌شد (یا Fast Refresh در توسعه)، ری‌اکت کل className
   * را بازنویسی می‌کرد و کلاس می‌پرید — و چون observer دیگر نگاه نمی‌کرد، عنصر
   * برای همیشه نامرئی می‌ماند.
   */
  const [revealed, setRevealed] = React.useState(false);

  React.useEffect(() => {
    const node = ref.current;
    if (!node) return;

    // با «حرکت کمتر» خود CSS عنصر را از اول کامل نشان می‌دهد؛ ناظری لازم نیست
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setRevealed(true);
            if (once) observer.unobserve(entry.target);
          } else if (!once) {
            setRevealed(false);
          }
        }
      },
      { threshold, rootMargin: "0px 0px -8% 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [once, threshold]);

  return (
    <Tag
      ref={ref as React.Ref<never>}
      data-reveal={variant}
      style={{ "--reveal-delay": `${delay}ms` } as React.CSSProperties}
      className={cn(className, revealed && "is-revealed")}
    >
      {children}
    </Tag>
  );
}

/**
 * پلکان خودکار: به فرزندان مستقیم خود تأخیر تدریجی می‌دهد.
 * برای گریدهای محصول و لیست‌ها استفاده می‌شود.
 */
export function RevealGroup({
  children,
  className,
  step = 70,
  variant = "up",
  start = 0,
}: {
  children: React.ReactNode;
  className?: string;
  step?: number;
  variant?: RevealVariant;
  start?: number;
}) {
  return (
    <div className={className}>
      {React.Children.map(children, (child, index) => (
        <Reveal variant={variant} delay={start + index * step}>
          {child}
        </Reveal>
      ))}
    </div>
  );
}
