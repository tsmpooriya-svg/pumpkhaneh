"use client";

import * as React from "react";

import { cn, toEnDigits } from "@/lib/utils";

/**
 * ورودی کد تأیید — ایده از 21st.dev «Verification Code» (diarmuradi/verification-4):
 * خانه‌های جدا برای هر رقم.
 *
 * زیرش یک input واقعی است که روی همهٔ خانه‌ها کشیده شده؛ پس چسباندن، پر شدن
 * خودکار از پیامک (one-time-code) و پاک کردن با Backspace همه بی‌دردسر کار
 * می‌کنند و خانه‌ها فقط نمایش‌اند.
 */
export function OtpInput({
  length,
  name,
  invalid,
  disabled,
  onComplete,
}: {
  length: number;
  name: string;
  invalid?: boolean;
  disabled?: boolean;
  onComplete?: (code: string) => void;
}) {
  const [value, setValue] = React.useState("");
  const [focused, setFocused] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const onChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const digits = toEnDigits(event.target.value).replace(/\D/g, "").slice(0, length);
    setValue(digits);
    if (digits.length === length) onComplete?.(digits);
  };

  return (
    <div dir="ltr" className={cn("relative mx-auto w-fit", invalid && "anim-shake")}>
      <input
        ref={inputRef}
        name={name}
        value={value}
        onChange={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]*"
        maxLength={length}
        disabled={disabled}
        aria-label="کد تأیید"
        aria-invalid={invalid || undefined}
        className="absolute inset-0 z-10 h-full w-full cursor-text opacity-0"
      />
      <div className="flex gap-2.5" aria-hidden>
        {Array.from({ length }, (_, i) => {
          const char = value[i];
          const active = focused && (i === value.length || (i === length - 1 && value.length === length));
          return (
            <span
              key={i}
              className={cn(
                "grid size-14 place-items-center rounded-xl border font-mono text-2xl font-semibold sm:size-16",
                "bg-[color-mix(in_oklab,var(--bg-inset)_72%,transparent)] text-[var(--fg-primary)]",
                "transition-[border-color,box-shadow] duration-200",
                invalid
                  ? "border-[var(--danger)]"
                  : active
                    ? "border-[var(--brand)] shadow-[0_0_0_3px_var(--brand-soft)]"
                    : char
                      ? "border-[var(--border-default)]"
                      : "border-[var(--border-subtle)]",
              )}
            >
              {char ?? (active ? <span className="h-6 w-px animate-pulse bg-[var(--brand)]" /> : null)}
            </span>
          );
        })}
      </div>
    </div>
  );
}
