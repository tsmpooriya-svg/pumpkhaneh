"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import * as React from "react";

import { cn } from "@/lib/utils";

import { PHONE_PATH, SOCIAL_PATHS } from "./social-icons";

type Action = {
  key: string;
  label: string;
  hint?: string;
  href: string;
  path: string;
  external?: boolean;
  internal?: boolean;
};

/** آیکون «پیگیری» — جعبهٔ بسته با تیک */
const TRACK_PATH =
  "M12 2 3 6.5v11L12 22l9-4.5v-11L12 2Zm0 2.2 6.6 3.3L12 10.8 5.4 7.5 12 4.2ZM5 9.1l6 3v7.6l-6-3V9.1Zm8 10.6v-7.6l6-3v7.6l-6 3Z";

/**
 * دکمهٔ شناور تماس سریع — فقط موبایل و تبلت.
 *
 * الهام از «Floating Action Button» در 21st.dev: یک دکمهٔ گرد که با لمس، چند
 * اقدام را پشت سر هم و با تأخیر پلکانی باز می‌کند. پیاده‌سازی بدون کتابخانهٔ
 * انیمیشن و با توکن‌های مسی خود سایت است.
 *
 * چرا فقط موبایل: روی دسکتاپ شماره در هدر و فوتر جلوی چشم است؛ روی گوشی،
 * کسی که پمپش خوابیده می‌خواهد با یک لمس زنگ بزند یا عکس قطعه را در
 * واتس‌اپ بفرستد.
 *
 * در صفحهٔ محصول بالاتر می‌نشیند تا روی نوار چسبان «استعلام قیمت» نیفتد.
 */
export function QuickContact({
  phone,
  phoneRaw,
  whatsappRaw,
  telegramHref,
}: {
  phone: string;
  phoneRaw: string;
  whatsappRaw: string;
  telegramHref: string;
}) {
  const [open, setOpen] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const toggleRef = React.useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const menuId = React.useId();

  const onProductPage = /^\/products\/[^/]+/.test(pathname ?? "");

  // با عوض شدن صفحه بسته شود — الگوی «حالت از روی prop» بدون effect
  const [lastPath, setLastPath] = React.useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  /*
    تا کاربر کمی پایین نرفته، دکمه نشان داده نمی‌شود: در صفحهٔ اصلی روی گوشی،
    دکمهٔ «جستجو»ی هیرو دقیقاً همان گوشه‌ای است که این دکمه می‌نشیند.
  */
  const [scrolled, setScrolled] = React.useState(false);
  React.useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setScrolled(window.scrollY > Math.min(480, window.innerHeight * 0.6));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  const visible = scrolled || open;

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      // فوکوس به دکمه برگردد، وگرنه کاربر کیبورد در صفحه گم می‌شود
      toggleRef.current?.focus();
    };
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  const actions: Action[] = [
    { key: "call", label: "تماس تلفنی", hint: phone, href: `tel:${phoneRaw}`, path: PHONE_PATH },
    ...(whatsappRaw
      ? [
          {
            key: "whatsapp",
            label: "واتس‌اپ",
            hint: "عکس قطعه رو بفرستید",
            href: `https://wa.me/${whatsappRaw}`,
            path: SOCIAL_PATHS.whatsapp ?? "",
            external: true,
          },
        ]
      : []),
    ...(telegramHref
      ? [
          {
            key: "telegram",
            label: "تلگرام",
            href: telegramHref,
            path: SOCIAL_PATHS.telegram ?? "",
            external: true,
          },
        ]
      : []),
    { key: "track", label: "پیگیری سفارش", href: "/track", path: TRACK_PATH, internal: true },
  ];

  return (
    <div
      ref={rootRef}
      className={cn(
        "fixed end-4 z-[35] flex flex-col items-end gap-3 lg:hidden",
        "transition-[bottom,opacity,translate] duration-300 [transition-timing-function:var(--ease-out-expo)]",
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0",
        onProductPage
          ? "bottom-[calc(5.5rem+env(safe-area-inset-bottom))]"
          : "bottom-[calc(1.25rem+env(safe-area-inset-bottom))]",
      )}
    >
      <ul
        id={menuId}
        aria-label="راه‌های تماس سریع"
        className={cn("flex flex-col items-end gap-2", !open && "pointer-events-none")}
        aria-hidden={!open}
      >
        {actions.map((action, index) => {
          const content = (
            <>
              <span className="flex flex-col items-end leading-tight">
                <span className="text-meta font-semibold text-[var(--fg-primary)]">{action.label}</span>
                {action.hint && (
                  <span className="num mt-0.5 text-micro text-[var(--fg-subtle)]">{action.hint}</span>
                )}
              </span>
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--brand-soft)] text-[var(--brand)]">
                <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
                  <path d={action.path} />
                </svg>
              </span>
            </>
          );
          const className =
            "press flex items-center gap-3 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-glass-strong)] py-1.5 ps-4 pe-1.5 shadow-[var(--shadow-lg)] backdrop-blur-xl outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)]";

          return (
            <li
              key={action.key}
              className={cn(
                "transition-[opacity,transform] duration-300 [transition-timing-function:var(--ease-spring)]",
                open ? "translate-y-0 scale-100 opacity-100" : "translate-y-3 scale-90 opacity-0",
              )}
              // پلکانی: نزدیک‌ترین گزینه به دکمه اول باز می‌شود
              style={{ transitionDelay: open ? `${(actions.length - 1 - index) * 45}ms` : "0ms" }}
            >
              {action.internal ? (
                <Link href={action.href} className={className} tabIndex={open ? 0 : -1}>
                  {content}
                </Link>
              ) : (
                <a
                  href={action.href}
                  className={className}
                  tabIndex={open ? 0 : -1}
                  {...(action.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                >
                  {content}
                </a>
              )}
            </li>
          );
        })}
      </ul>

      <button
        ref={toggleRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={open ? "بستن راه‌های تماس" : "تماس سریع با کارشناس"}
        // تا پنهان است، با Tab هم به آن نرسیم
        tabIndex={visible ? 0 : -1}
        className={cn(
          "press relative grid size-14 place-items-center rounded-full bg-[var(--brand)] text-[var(--fg-on-brand)]",
          "shadow-[var(--shadow-brand)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-base)]",
          !open && "[animation:aria-pulse-ring_2.4s_var(--ease-out-expo)_3]",
        )}
      >
        <svg
          viewBox="0 0 24 24"
          className={cn(
            "absolute size-6 transition-[opacity,transform] duration-300",
            open ? "rotate-90 scale-50 opacity-0" : "rotate-0 scale-100 opacity-100",
          )}
          fill="currentColor"
          aria-hidden
        >
          <path d={PHONE_PATH} />
        </svg>
        <svg
          viewBox="0 0 24 24"
          className={cn(
            "absolute size-6 transition-[opacity,transform] duration-300",
            open ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-50 opacity-0",
          )}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          aria-hidden
        >
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>
    </div>
  );
}
