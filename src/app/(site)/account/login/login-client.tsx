"use client";

import Link from "next/link";
import * as React from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { DrawOnView } from "@/components/motion/draw-on-view";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { PartArt } from "@/components/ui/part-art";
import { cn, toEnDigits, toFaDigits } from "@/lib/utils";
import { loginAction, type LoginState } from "@/modules/account/actions";

const CODE_LENGTH = 5;
const initial: LoginState = { step: "phone" };

/**
 * ورود مشتری در دو مرحله: شماره، سپس کد پیامکی.
 *
 * ورودی کد الهام از «OTP Input» در 21st.dev: چسباندن کل کد در هر خانه، پر شدن
 * خودکار از پیامک (autocomplete=one-time-code)، برگشت با Backspace و ارسال
 * خودکار وقتی کامل شد. بدون کتابخانه و با کامپوننت‌های خود سایت.
 */
export function LoginClient({ next }: { next: string }) {
  const [state, action] = useActionState(loginAction, initial);
  const [editPhone, setEditPhone] = React.useState(false);
  const [resendSeconds, setResendSeconds] = React.useState(0);
  const [issue, setIssue] = React.useState(0);

  /*
    هر پاسخ تازه: ویرایش شماره بسته می‌شود. فقط پاسخی که زمان ارسال دوباره دارد
    (یعنی کد تازه یا کد منقضی) خانه‌های کد را از نو می‌سازد؛ خطای «کد اشتباه»
    رقم‌های نوشته‌شده را نگه می‌دارد تا کاربر فقط همان را درست کند.
  */
  const [seen, setSeen] = React.useState(state);
  if (seen !== state) {
    setSeen(state);
    setEditPhone(false);
    if (state.resendIn !== undefined) {
      setResendSeconds(state.resendIn);
      setIssue((n) => n + 1);
    }
  }

  const onCodeStep = state.step === "code" && Boolean(state.phone) && !editPhone;

  return (
    <div className="mx-auto grid max-w-4xl overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elev-1)] shadow-[var(--shadow-lg)] md:grid-cols-[1fr_1.1fr]">
      {/* ستون معرفی */}
      <div className="blueprint relative hidden flex-col justify-between overflow-hidden border-e border-[var(--border-hairline)] p-8 md:flex">
        <div>
          <p className="eyebrow mb-3">حساب کاربری</p>
          <h2 className="font-display text-2xl font-extrabold leading-[1.6]">همهٔ سفارش‌هاتون، یه‌جا</h2>
          <ul className="mt-6 space-y-3 text-sm text-[var(--fg-muted)]">
            {[
              "وضعیت هر استعلام و سفارش، بدون نیاز به شمارهٔ پرونده",
              "پرداخت آنلاین پیش‌فاکتور",
              "اطلاعات تماس و نشانی ذخیره‌شده برای سفارش بعدی",
            ].map((item) => (
              <li key={item} className="flex gap-3 leading-7">
                <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-[var(--brand)]" aria-hidden />
                {item}
              </li>
            ))}
          </ul>
        </div>
        <DrawOnView className="pointer-events-none absolute -bottom-16 -start-16 size-64 text-[var(--brand)] opacity-25">
          <PartArt art="impeller" className="size-full" strokeWidth={0.9} />
        </DrawOnView>
        <p className="relative text-micro text-[var(--fg-subtle)]">بدون رمز عبور — فقط با کد پیامکی.</p>
      </div>

      {/* فرم */}
      <div className="p-6 sm:p-10">
        {onCodeStep ? (
          <CodeStep
            key={issue}
            phone={state.phone!}
            next={next}
            state={state}
            resendSeconds={resendSeconds}
            action={action}
            onEditPhone={() => setEditPhone(true)}
          />
        ) : (
          <PhoneStep state={editPhone ? { step: "phone", phone: state.phone } : state} action={action} />
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function PhoneStep({ state, action }: { state: LoginState; action: (formData: FormData) => void }) {
  return (
    <form action={action} noValidate>
      <input type="hidden" name="intent" value="request" />
      <h1 className="font-display text-2xl font-extrabold">ورود یا ثبت‌نام</h1>
      <p className="mt-2 text-meta leading-7 text-[var(--fg-muted)]">
        شمارهٔ موبایلتون رو بزنید تا یه کد پنج‌رقمی براتون پیامک کنیم. اگه قبلاً استعلام ثبت کرده باشید، همه‌شون توی حسابتون هست.
      </p>

      <Field label="شمارهٔ موبایل" htmlFor="login-phone" error={state.error} className="mt-7" required>
        <Input
          id="login-phone"
          name="phone"
          type="tel"
          inputMode="tel"
          dir="ltr"
          autoComplete="tel"
          placeholder="09xxxxxxxxx"
          defaultValue={state.phone ?? ""}
          invalid={Boolean(state.error)}
          className="h-12 text-center font-mono text-base tracking-[0.15em]"
          autoFocus
          required
        />
      </Field>

      <SubmitButton idle="دریافت کد ورود" busy="در حال فرستادن…" />

      <p className="mt-5 text-center text-micro leading-6 text-[var(--fg-subtle)]">
        با ورود، <Link href="/terms" className="underline-offset-4 hover:underline">شرایط</Link> و{" "}
        <Link href="/privacy" className="underline-offset-4 hover:underline">حریم خصوصی</Link> سایت رو می‌پذیرید.
      </p>
    </form>
  );
}

/* -------------------------------------------------------------------------- */

function CodeStep({
  phone,
  next,
  state,
  resendSeconds,
  action,
  onEditPhone,
}: {
  phone: string;
  next: string;
  state: LoginState;
  resendSeconds: number;
  action: (formData: FormData) => void;
  onEditPhone: () => void;
}) {
  const formRef = React.useRef<HTMLFormElement>(null);
  const [code, setCode] = React.useState("");
  // زمان‌ها فقط در مقداردهی اولیه و تایمر خوانده می‌شوند، نه در خود رندر
  const [resendAt] = React.useState(() => Date.now() + resendSeconds * 1000);
  const [now, setNow] = React.useState(() => Date.now());
  const resendIn = Math.max(0, Math.ceil((resendAt - now) / 1000));

  React.useEffect(() => {
    if (resendIn <= 0) return;
    const id = window.setTimeout(() => setNow(Date.now()), 1000);
    return () => window.clearTimeout(id);
  }, [resendIn, now]);

  const onComplete = (value: string) => {
    setCode(value);
    if (value.length === CODE_LENGTH) requestAnimationFrame(() => formRef.current?.requestSubmit());
  };

  return (
    <div>
      <h1 className="font-display text-2xl font-extrabold">کد ورود رو وارد کنید</h1>
      <p className="mt-2 text-meta leading-7 text-[var(--fg-muted)]">
        {state.message} کد پنج‌رقمی به{" "}
        <bdi dir="ltr" className="num font-mono text-[var(--fg-primary)]">
          {toFaDigits(phone)}
        </bdi>{" "}
        رفت.{" "}
        <button type="button" onClick={onEditPhone} className="font-medium text-[var(--brand-text)] underline-offset-4 hover:underline">
          ویرایش شماره
        </button>
      </p>

      {state.devHint && (
        <p className="mt-4 rounded-lg border border-dashed border-[var(--border-default)] bg-[var(--bg-elev-2)] p-3 text-micro leading-6 text-[var(--fg-muted)]">
          محیط توسعه: پیامک تنظیم نشده و کد در لاگ سرور چاپ شده است.
        </p>
      )}

      <form ref={formRef} action={action} className="mt-7">
        <input type="hidden" name="intent" value="verify" />
        <input type="hidden" name="phone" value={phone} />
        <input type="hidden" name="next" value={next} />
        <input type="hidden" name="code" value={code} />
        <CodeInput onChange={onComplete} invalid={Boolean(state.error)} />

        {state.error && (
          <p role="alert" className="mt-4 text-center text-meta text-[var(--danger-text)]">
            {state.error}
          </p>
        )}

        <SubmitButton idle="ورود" busy="در حال بررسی…" disabled={code.length !== CODE_LENGTH} />
      </form>

      <form action={action} className="mt-4 text-center">
        <input type="hidden" name="intent" value="request" />
        <input type="hidden" name="phone" value={phone} />
        {resendIn > 0 ? (
          <p className="text-meta text-[var(--fg-subtle)]">
            ارسال دوباره تا <span className="num">{toFaDigits(resendIn)}</span> ثانیهٔ دیگه
          </p>
        ) : (
          <ResendButton />
        )}
      </form>
    </div>
  );
}

/**
 * پنج خانهٔ کد. یک input واقعی برای هر رقم، ولی منطق یک‌جا: چسباندن یا پر شدن
 * خودکار از پیامک در هر خانه، کل کد را پخش می‌کند. ترتیب خانه‌ها چپ‌به‌راست
 * است، همان‌طور که کد در پیامک خوانده می‌شود.
 */
function CodeInput({ onChange, invalid }: { onChange: (value: string) => void; invalid: boolean }) {
  const [digits, setDigits] = React.useState<string[]>(() => Array(CODE_LENGTH).fill(""));
  const refs = React.useRef<Array<HTMLInputElement | null>>([]);

  const commit = (nextDigits: string[]) => {
    setDigits(nextDigits);
    onChange(nextDigits.join(""));
  };

  const fill = (start: number, raw: string) => {
    const incoming = toEnDigits(raw).replace(/\D/g, "").split("");
    if (incoming.length === 0) return;
    const nextDigits = [...digits];
    let index = start;
    // کد کامل از هر خانه‌ای که چسبانده شود، از اول نوشته می‌شود
    if (incoming.length >= CODE_LENGTH) index = 0;
    for (const d of incoming) {
      if (index >= CODE_LENGTH) break;
      nextDigits[index++] = d;
    }
    commit(nextDigits);
    refs.current[Math.min(index, CODE_LENGTH - 1)]?.focus();
  };

  return (
    <div dir="ltr" className="flex justify-center gap-2.5 sm:gap-3" role="group" aria-label="کد پنج‌رقمی ورود">
      {digits.map((digit, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          value={digit ? toFaDigits(digit) : ""}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          aria-label={`رقم ${toFaDigits(i + 1)}`}
          autoFocus={i === 0}
          maxLength={CODE_LENGTH}
          onChange={(e) => {
            const value = e.target.value;
            if (value === "") {
              const nextDigits = [...digits];
              nextDigits[i] = "";
              commit(nextDigits);
              return;
            }
            fill(i, value.slice(-CODE_LENGTH));
          }}
          onPaste={(e) => {
            e.preventDefault();
            fill(i, e.clipboardData.getData("text"));
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !digits[i] && i > 0) {
              const nextDigits = [...digits];
              nextDigits[i - 1] = "";
              commit(nextDigits);
              refs.current[i - 1]?.focus();
              e.preventDefault();
            } else if (e.key === "ArrowLeft" && i > 0) {
              refs.current[i - 1]?.focus();
            } else if (e.key === "ArrowRight" && i < CODE_LENGTH - 1) {
              refs.current[i + 1]?.focus();
            }
          }}
          onFocus={(e) => e.target.select()}
          className={cn(
            "num size-12 rounded-xl border bg-[var(--bg-inset)] text-center font-display text-xl font-bold outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)] sm:size-14",
            "transition-[border-color,box-shadow,background-color] duration-200",
            "focus:border-[var(--brand)] focus:bg-[var(--bg-elev-2)] focus:shadow-[0_0_0_3px_var(--brand-soft)]",
            invalid ? "border-[var(--danger)]" : digit ? "border-[var(--border-brand)]" : "border-[var(--border-subtle)]",
          )}
        />
      ))}
    </div>
  );
}

function SubmitButton({ idle, busy, disabled }: { idle: string; busy: string; disabled?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="mt-6 w-full" loading={pending} disabled={pending || disabled}>
      {pending ? busy : idle}
    </Button>
  );
}

function ResendButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="text-meta font-medium text-[var(--brand-text)] underline-offset-4 hover:underline disabled:opacity-50"
    >
      {pending ? "در حال فرستادن…" : "فرستادن دوبارهٔ کد"}
    </button>
  );
}
