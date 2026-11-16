"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * تراشهٔ کپی با بازخورد تیک — الگوی «Copy Button» در 21st.dev.
 * مقدار را نشان می‌دهد و با یک کلیک در کلیپ‌بورد می‌گذارد.
 */
export function CopyChip({
  value,
  label,
  display,
  fallbackHref,
}: {
  value: string;
  label: string;
  /** متن نمایشی، اگر با مقدار کپی‌شونده فرق دارد (مثلاً شماره با ارقام فارسی) */
  display?: string;
  /** اگر کلیپ‌بورد در دسترس نبود به کجا برود؛ پیش‌فرض mailto */
  fallbackHref?: string;
}) {
  const [copied, setCopied] = React.useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = fallbackHref ?? `mailto:${value}`;
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`${label}: ${display ?? value}`}
      className={cn(
        "liquid-glass-sm press inline-flex h-8 items-center gap-2 rounded-full ps-3 pe-3.5 text-micro transition-colors",
        copied ? "text-[var(--ok-text)]" : "text-[var(--fg-secondary)] hover:text-[var(--brand)]",
      )}
    >
      <span dir="ltr">{display ?? value}</span>
      <svg viewBox="0 0 16 16" className="size-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
        {copied ? (
          <path d="m3 8.5 3.2 3L13 4.5" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <>
            <rect x="5" y="5" width="8" height="8" rx="1.5" />
            <path d="M3 10.5V4a1 1 0 0 1 1-1h6.5" strokeLinecap="round" />
          </>
        )}
      </svg>
      <span className="sr-only" aria-live="polite">
        {copied ? "کپی شد" : ""}
      </span>
    </button>
  );
}
