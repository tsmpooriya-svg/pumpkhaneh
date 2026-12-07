"use client";

import { BrandMark } from "@/components/ui/brand-mark";
import { PK_REVEAL_RELEASE_MS, PumpkhanehGlassReveal } from "@/components/ui/liquid-glass-logo-reveal";
import { useRouter } from "next/navigation";
import * as React from "react";
import { createPortal } from "react-dom";
import { useActionState } from "react";

import { cn } from "@/lib/utils";
import { login, type LoginState } from "@/modules/auth/actions";

/**
 * فرم ورود — الهام از «Liquid Glass Login» و «Success Login Card» در 21st.dev.
 *
 * چهار حالت با انیمیشن خودش:
 *   idle    → شیشه آرام است
 *   pending → دکمه به نوار پیشرفت تبدیل می‌شود و نشان برند می‌چرخد
 *   error   → کارت می‌لرزد، فیلدها قرمز می‌شوند و پیام از بالا می‌لغزد
 *   success → تیک کشیده می‌شود، «خوش آمدید» می‌آید، بعد یک دایرهٔ مسی از دکمه
 *             بزرگ می‌شود و کل صفحه را می‌پوشاند (iris)؛ روی آن همان لودینگ
 *             شیشه‌ای سایت («Liquid Glass Logo Reveal» از 21st.dev) پخش می‌شود و
 *             پنل باز می‌شود
 *
 * پس از ورود، علامت «pk-just-in» در sessionStorage گذاشته می‌شود تا پوستهٔ
 * پنل انیمیشن ورودش را فقط همین یک‌بار اجرا کند.
 */

const initialState: LoginState = { status: "idle" };

export function LoginForm() {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(login, initialState);
  const [showPassword, setShowPassword] = React.useState(false);
  // ایمیل کنترل‌شده است تا بعد از خطا پاک نشود (React فرم را پس از اکشن ریست می‌کند)
  const [email, setEmail] = React.useState("");
  const [shake, setShake] = React.useState(0);
  const [prevState, setPrevState] = React.useState(state);
  const [iris, setIris] = React.useState<{ x: number; y: number } | null>(null);
  const buttonRef = React.useRef<HTMLButtonElement>(null);
  const cardRef = React.useRef<HTMLDivElement>(null);

  // هر پاسخ تازهٔ خطا یک لرزش؛ الگوی رسمی «تنظیم state هنگام تغییر ورودی»
  if (prevState !== state) {
    setPrevState(state);
    if (state.status === "error") setShake((n) => n + 1);
  }

  // لرزش با Web Animations تا کارت (و متن تایپ‌شده) دوباره mount نشود
  React.useEffect(() => {
    if (shake === 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    cardRef.current?.animate(
      [
        { transform: "translateX(0)" },
        { transform: "translateX(-14px) rotate(-0.6deg)" },
        { transform: "translateX(12px) rotate(0.5deg)" },
        { transform: "translateX(-8px)" },
        { transform: "translateX(5px)" },
        { transform: "translateX(0)" },
      ],
      { duration: 520, easing: "cubic-bezier(.36,.07,.19,.97)" },
    );
  }, [shake]);

  const success = state.status === "success";

  React.useEffect(() => {
    if (!success) return;
    try {
      sessionStorage.setItem("pk-just-in", "1");
    } catch {
      /* حالت خصوصی */
    }
    router.prefetch("/admin");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const r = buttonRef.current?.getBoundingClientRect();
    const t1 = window.setTimeout(
      () => setIris({ x: r ? r.left + r.width / 2 : innerWidth / 2, y: r ? r.top + r.height / 2 : innerHeight / 2 }),
      reduce ? 0 : 900,
    );
    // پنل وقتی باز می‌شود که شیشه لوگو را رها کرده باشد
    const t2 = window.setTimeout(() => router.replace("/admin"), reduce ? 50 : 900 + PK_REVEAL_RELEASE_MS + 450);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [success, router]);

  const fieldError = (key: "email" | "password") => state.status === "error" && Boolean(state.errors?.[key]);
  const anyError = state.status === "error";

  return (
    <>
      <div
        ref={cardRef}
        className={cn(
          "login-card liquid-glass-strong relative w-full rounded-[1.75rem] p-7 sm:p-9",
          anyError && "is-error",
          success && "login-success",
        )}
      >
        {/* نشان برند — در حالت انتظار می‌چرخد، در خطا یک لحظه قرمز، در موفقیت سبز */}
        <div className="mb-7 flex flex-col items-center text-center">
          <span
            className={cn(
              "login-mark liquid-glass-sm grid size-16 place-items-center rounded-2xl transition-colors duration-300",
              pending && "is-pending",
              anyError && !pending && "is-error",
              success && "is-success",
            )}
          >
            {success ? (
              <svg viewBox="0 0 24 24" className="size-8 text-[var(--ok)]" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
                <path className="login-check" d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" pathLength={1} />
              </svg>
            ) : (
              <BrandMark priority className={cn("size-11 transition-[filter] duration-300", anyError && !pending && "hue-rotate-[-25deg] saturate-150")} />
            )}
          </span>

          <h1 className="mt-5 font-display text-xl font-extrabold" aria-live="polite">
            {success ? `خوش آمدید، ${state.name ?? ""}` : "ورود به پنل مدیریت"}
          </h1>
          <p className="mt-1.5 text-micro text-[var(--fg-muted)]">
            {success ? "در حال باز کردن پنل…" : "با ایمیل و رمز عبور حساب کارکنان وارد شوید"}
          </p>
        </div>

        <form
          action={formAction}
          noValidate
          className={cn(
            "max-h-[40rem] space-y-4 transition-[max-height,opacity] duration-500 [transition-timing-function:var(--ease-out-expo)]",
            success && "pointer-events-none max-h-0 overflow-hidden opacity-0",
          )}
        >
          {/* پیام خطا — از بالا می‌لغزد */}
          {anyError && state.message && (
            <p
              key={`m-${shake}`}
              role="alert"
              className="login-alert flex items-start gap-2.5 rounded-xl border border-[color-mix(in_oklab,var(--danger)_45%,transparent)] bg-[var(--danger-soft)] px-3.5 py-3 text-meta leading-6 text-[var(--danger-text)]"
            >
              <svg viewBox="0 0 20 20" className="mt-0.5 size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                <circle cx="10" cy="10" r="7.5" />
                <path d="M10 6v4.5M10 13.5h.01" strokeLinecap="round" />
              </svg>
              {state.message}
            </p>
          )}

          <GlassField
            id="email"
            label="ایمیل"
            error={state.status === "error" ? state.errors?.email : undefined}
            invalid={fieldError("email") || (anyError && !state.errors)}
          >
            <input
              id="email"
              name="email"
              type="email"
              dir="ltr"
              autoComplete="username"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoFocus
              aria-invalid={fieldError("email") || undefined}
              className="login-input"
            />
          </GlassField>

          <GlassField
            id="password"
            label="رمز عبور"
            error={state.status === "error" ? state.errors?.password : undefined}
            invalid={fieldError("password") || (anyError && !state.errors)}
          >
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              dir="ltr"
              autoComplete="current-password"
              required
              aria-invalid={fieldError("password") || undefined}
              className="login-input pe-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "پنهان کردن رمز" : "نمایش رمز"}
              className="absolute inset-y-0 end-0 grid w-11 place-items-center text-[var(--fg-subtle)] transition-colors hover:text-[var(--brand)]"
            >
              <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
                {showPassword ? (
                  <>
                    <path d="M3 3l14 14M8.2 8.3a2.5 2.5 0 0 0 3.5 3.5" strokeLinecap="round" />
                    <path d="M6.3 6.4C4.4 7.5 3 9.2 2.5 10c1.2 2.2 4.1 5 7.5 5 1.2 0 2.3-.3 3.3-.9M16 12.6c.7-.8 1.2-1.7 1.5-2.6-1.2-2.2-4.1-5-7.5-5-.5 0-1 .05-1.5.15" strokeLinecap="round" />
                  </>
                ) : (
                  <>
                    <path d="M2.5 10C3.7 7.8 6.6 5 10 5s6.3 2.8 7.5 5c-1.2 2.2-4.1 5-7.5 5s-6.3-2.8-7.5-5Z" />
                    <circle cx="10" cy="10" r="2.5" />
                  </>
                )}
              </svg>
            </button>
          </GlassField>

          <button
            ref={buttonRef}
            type="submit"
            disabled={pending || success}
            className={cn(
              "login-submit relative mt-2 flex h-13 w-full items-center justify-center gap-2 overflow-hidden rounded-xl text-sm font-medium",
              "bg-[var(--brand)] text-[var(--fg-on-brand)] transition-[background-color,box-shadow] duration-300",
              "hover:bg-[var(--brand-hover)] hover:shadow-[var(--shadow-brand)] disabled:cursor-wait",
              pending && "is-pending",
            )}
          >
            <span className="relative z-10">{pending ? "در حال بررسی…" : "ورود به پنل"}</span>
            {/* نوار پیشرفت مایع داخل دکمه */}
            <span aria-hidden className="login-progress absolute inset-0" />
          </button>
        </form>
      </div>

      {/* دایرهٔ مسی که از دکمه بزرگ می‌شود و صفحه را می‌پوشاند */}
      {/*
        پرده باید به body پورتال شود: والد کارت فیلتر/transform دارد و
        `position: fixed` را به کادر خودش محدود می‌کرد؛ نتیجه یک مستطیل سیاه
        هم‌اندازهٔ کارت بود به‌جای پوشاندن کل صفحه.
      */}
      {iris && createPortal(
        <div
          aria-hidden
          className="login-iris fixed inset-0 z-[300] bg-[#0b0b0c]"
          style={{ "--ix": `${iris.x}px`, "--iy": `${iris.y}px` } as React.CSSProperties}
        >
          <div className="login-iris-ring absolute inset-0" />
          <PumpkhanehGlassReveal clear className="login-glass absolute left-1/2 top-1/2 size-[min(80vw,420px)] -translate-x-1/2 -translate-y-1/2" />
        </div>,
        document.body,
      )}
    </>
  );
}

function GlassField({
  id,
  label,
  error,
  invalid,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  invalid?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-micro font-medium text-[var(--fg-secondary)]">
        {label}
      </label>
      <div className={cn("login-field relative rounded-xl", invalid && "is-invalid")}>{children}</div>
      {error && (
        <p className="login-alert mt-1.5 text-micro text-[var(--danger-text)]" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}
