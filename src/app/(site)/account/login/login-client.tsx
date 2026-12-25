"use client";

import Link from "next/link";
import * as React from "react";
import { useActionState } from "react";

import { OtpInput } from "@/components/account/otp-input";
import { markAccountStale, notifyAccountChanged } from "@/components/account/use-account";
import { siteConfig } from "@/config/site";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { toFaDigits } from "@/lib/utils";
import {
  passwordLogin,
  requestCode,
  signup,
  verifyCode,
  type LoginState,
} from "@/modules/account/actions";

const OTP_LENGTH = 5;

/**
 * ورود و ثبت‌نام در یک جا: شماره → کد. حسابی که وجود نداشته باشد با اولین
 * کد درست ساخته می‌شود، پس «ثبت‌نام» جدا لازم نیست.
 */
export function LoginClient({
  next,
  otpEnabled,
  googleEnabled,
  googleEmail,
  notice,
}: {
  next: string;
  otpEnabled: boolean;
  googleEnabled: boolean;
  googleEmail: string | null;
  notice?: string;
}) {
  const [identifier, setIdentifier] = React.useState("");
  const [step, setStep] = React.useState<"identifier" | "code" | "password" | "signup">("identifier");
  const [codeState, requestAction, requesting] = useActionState(requestCode, { step: "phone" } as LoginState);
  const [verifyState, verifyAction, verifying] = useActionState(verifyCode, { step: "code" } as LoginState);
  const [passState, passAction, signingIn] = useActionState(passwordLogin, { step: "password" } as LoginState);
  const [signState, signAction, signing] = useActionState(signup, { step: "signup" } as LoginState);

  /* ورود موفق با redirect تمام می‌شود؛ بعد از هر تلاش به هدر خبر می‌دهیم حساب را دوباره بخواند */
  const busy = verifying || signingIn || signing;
  const wasBusy = React.useRef(false);
  React.useEffect(() => {
    if (busy) markAccountStale();
    else if (wasBusy.current) notifyAccountChanged();
    wasBusy.current = busy;
  }, [busy]);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      if (codeState.step === "code") {
        setStep("code");
        if (codeState.identifier) setIdentifier(codeState.identifier);
      } else if (codeState.step === "password") {
        setStep("password");
        if (codeState.identifier) setIdentifier(codeState.identifier);
      } else if (codeState.step === "signup") setStep("signup");
    }, 0);
    return () => window.clearTimeout(timer);
  }, [codeState]);

  const error = step === "password" ? passState.error ?? codeState.error : codeState.step === "phone" ? codeState.error : undefined;
  const identifierKind = codeState.kind ?? passState.kind;
  const displayIdentifier = codeState.identifier ?? passState.identifier ?? identifier;

  return (
    <div className="relative">
      <div className="mb-7">
        <span className="mb-4 grid size-12 place-items-center rounded-xl border border-[var(--border-brand)] bg-[var(--brand-soft)] text-[var(--brand)]">
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
            {step === "code" ? <path d="M4 6.5h16v11H4zM4 7l8 6 8-6" strokeLinejoin="round" /> : <><circle cx="12" cy="8.5" r="3.5" /><path d="M5 19.5c1.2-3.3 3.9-5 7-5s5.8 1.7 7 5" strokeLinecap="round" /></>}
          </svg>
        </span>
        <h1 className="font-display text-2xl font-bold">{step === "code" ? "کد تأیید رو وارد کنید" : step === "password" ? "رمز حسابتون رو وارد کنید" : step === "signup" ? "حساب تازه بسازید" : "ورود یا ساخت حساب"}</h1>
        <p className="mt-2 text-meta leading-7 text-[var(--fg-muted)]">
          {step === "signup" ? "هنوز با این مشخصات حساب ندارید. فرم زیر رو پر کنید تا حسابتون ساخته بشه." : step === "code" ? codeState.message : step === "password" ? codeState.message ?? "با این مشخصات قبلاً حساب ساختید." : googleEmail !== null ? `برای وصل کردن گوگل${googleEmail ? ` (${googleEmail})` : ""}، فقط همین یک‌بار شناسه‌تان را تأیید کنید.` : "شماره موبایل یا ایمیلتون رو بنویسید. اگه حساب نداشته باشید همین‌جا می‌سازیم."}
        </p>
      </div>

      {notice && <p className="mb-5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] px-4 py-3 text-meta leading-7 text-[var(--fg-secondary)]" role="status">{notice}</p>}

      {step === "code" ? (
        <CodeStep
          phone={displayIdentifier}
          next={next}
          state={verifyState}
          action={verifyAction}
          pending={verifying}
          resendAction={requestAction}
          resending={requesting}
          resendIn={codeState.resendIn ?? 60}
          stamp={codeState}
          resendError={codeState.step === "phone" ? codeState.error : undefined}
          onChangePhone={() => { setStep("identifier"); setIdentifier(""); }}
        />
      ) : step === "password" ? (
        <>
          <form action={passAction} className="space-y-5" noValidate>
          <input type="hidden" name="next" value={next} />
          <Field label="ایمیل یا شماره موبایل" htmlFor="account-identifier-pass">
            <Input id="account-identifier-pass" name="identifier" type={identifierKind === "email" ? "email" : "tel"} dir="ltr" inputMode={identifierKind === "email" ? "email" : "tel"} autoComplete="username" className="h-12 text-start font-mono text-base" value={identifier} onChange={(e) => setIdentifier(e.target.value)} />
          </Field>
          {error && <p className="text-meta leading-7 text-[var(--danger-text)]" role="alert">{error}</p>}
          <Field label="رمز عبور" htmlFor="account-password"><Input id="account-password" name="password" type="password" dir="ltr" autoComplete="current-password" className="h-12 text-start" autoFocus /></Field>
          <Button type="submit" size="lg" className="w-full" loading={signingIn}>ورود</Button>
          </form>
          {otpEnabled && (
            <form action={requestAction} className="mt-4">
              <input type="hidden" name="identifier" value={identifier} />
              <input type="hidden" name="forceCode" value="1" />
              <button type="submit" className="w-full text-center text-meta font-medium text-[var(--fg-secondary)] transition-colors hover:text-[var(--brand)]">
                ورود با کد تأیید
              </button>
            </form>
          )}
        </>
      ) : step === "signup" ? (
        <form action={signAction} className="space-y-5" noValidate>
          <input type="hidden" name="next" value={next} />
          <input type="hidden" name="identifier" value={identifier} />
          <SignupFields identifier={codeState.identifier ?? identifier} errors={signState.errors ?? {}} />
          {signState.error && <p className="text-meta leading-7 text-[var(--danger-text)]" role="alert">{signState.error}</p>}
          <Button type="submit" size="lg" className="w-full" loading={signing}>ساخت حساب</Button>
          <button type="button" onClick={() => setStep("identifier")} className="h-11 w-full text-center text-meta font-medium text-[var(--fg-secondary)] transition-colors hover:text-[var(--brand)]">برگشت</button>
        </form>
      ) : (
        <form action={requestAction} className="space-y-5" noValidate>
          <Field label="ایمیل یا شماره موبایل" htmlFor="account-identifier" error={codeState.step === "phone" ? codeState.error : undefined}>
            <Input id="account-identifier" name="identifier" type="text" dir="ltr" inputMode="email" autoComplete="username" className="h-12 text-start font-mono text-base" value={identifier} onChange={(e) => setIdentifier(e.target.value)} invalid={Boolean(codeState.step === "phone" && codeState.error)} autoFocus />
          </Field>
          <Button type="submit" size="lg" className="w-full" loading={requesting}>ادامه</Button>
        </form>
      )}

      {step === "identifier" && googleEnabled && googleEmail === null && (
        <>
          <div className="my-6 flex items-center gap-3 text-micro text-[var(--fg-subtle)]"><span className="h-px flex-1 bg-[var(--border-hairline)]" />یا<span className="h-px flex-1 bg-[var(--border-hairline)]" /></div>
          <a href={`/api/account/google?next=${encodeURIComponent(next)}`} className="press flex h-12 w-full items-center justify-center gap-3 rounded-md border border-[var(--border-default)] bg-[var(--bg-elev-2)] text-sm font-medium text-[var(--fg-primary)] transition-colors hover:border-[var(--border-brand)]"><GoogleMark />ورود با گوگل</a>
        </>
      )}

      {step !== "code" && <p className="mt-6 text-center text-micro leading-6 text-[var(--fg-muted)]">مشکلی در ورود دارید؟ <a href={`tel:${siteConfig.contact.phonesRaw[0]}`} className="font-medium text-[var(--brand)] underline-offset-4 hover:underline">زنگ بزنید</a> یا <Link href="/contact" className="font-medium text-[var(--brand)] underline-offset-4 hover:underline">پیام بدید</Link></p>}
    </div>
  );
}

/** کنترل‌شده، چون React بعد از هر خطا فرم را خالی می‌کند */
function SignupFields({ identifier, errors }: { identifier: string; errors: Record<string, string> }) {
  const email = identifier.includes("@");
  const [v, setV] = React.useState({ fullName: "", phone: email ? "" : identifier, email: email ? identifier : "", password: "" });
  const bind = (name: keyof typeof v) => ({ id: `s-${name}`, name, value: v[name], invalid: Boolean(errors[name]), onChange: (e: React.ChangeEvent<HTMLInputElement>) => setV((s) => ({ ...s, [name]: e.target.value })) });
  return (
    <>
      <Field label="نام و نام خانوادگی" htmlFor="s-fullName" required error={errors.fullName}><Input {...bind("fullName")} autoComplete="name" className="h-12" autoFocus /></Field>
      <Field label="شماره موبایل" htmlFor="s-phone" required error={errors.phone}><Input {...bind("phone")} type="tel" inputMode="tel" dir="ltr" autoComplete="tel" className="h-12 text-start font-mono" /></Field>
      <Field label="ایمیل" htmlFor="s-email" error={errors.email} hint="اختیاری"><Input {...bind("email")} type="email" dir="ltr" autoComplete="email" className="h-12 text-start" /></Field>
      <Field label="رمز عبور" htmlFor="s-password" required error={errors.password} hint="حداقل ۸ حرف"><Input {...bind("password")} type="password" dir="ltr" autoComplete="new-password" className="h-12 text-start" /></Field>
    </>
  );
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function LoginClientLegacy({
  next,
  otpEnabled,
  googleEnabled,
  googleEmail,
  notice,
}: {
  next: string;
  otpEnabled: boolean;
  googleEnabled: boolean;
  /** فقط وقتی از گوگل برگشته و حساب تازه است؛ رشتهٔ خالی یعنی ایمیل نداشت */
  googleEmail: string | null;
  notice?: string;
}) {
  const [mode, setMode] = React.useState<"code" | "password">(otpEnabled ? "code" : "password");
  const [phone, setPhone] = React.useState("");

  const [codeState, requestAction, requesting] = useActionState(requestCode, { step: "phone" } as LoginState);
  const [verifyState, verifyAction, verifying] = useActionState(verifyCode, { step: "code" } as LoginState);
  const [passState, passAction, signingIn] = useActionState(passwordLogin, { step: "password" } as LoginState);

  /* ورود موفق با redirect تمام می‌شود و اگر مقصد همین صفحه باشد مسیر عوض نمی‌شود؛
     پس بعد از هر تلاش ورود به هدر خبر می‌دهیم تا حساب را دوباره بخواند */
  const signingInAny = verifying || signingIn;
  const wasSigningIn = React.useRef(false);
  React.useEffect(() => {
    if (signingInAny) markAccountStale();
    else if (wasSigningIn.current) notifyAccountChanged();
    wasSigningIn.current = signingInAny;
  }, [signingInAny]);

  /* مرحلهٔ کد وقتی باز می‌شود که سرور گفته کد رفته، و تا کسی «تغییر شماره» نزده می‌ماند */
  const [codeStepFor, setCodeStepFor] = React.useState<LoginState | null>(null);
  if (codeState.step === "code" && codeStepFor !== codeState) setCodeStepFor(codeState);
  if (codeState.step === "password" && mode !== "password" && codeStepFor !== codeState) {
    setCodeStepFor(codeState);
    setMode("password");
    if (codeState.phone) setPhone(codeState.phone);
  }

  const inCodeStep = mode === "code" && codeStepFor?.step === "code";

  return (
    <div className="relative">
      <div className="mb-7">
        <span className="mb-4 grid size-12 place-items-center rounded-xl border border-[var(--border-brand)] bg-[var(--brand-soft)] text-[var(--brand)]">
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      {inCodeStep ? (
              <path d="M4 6.5h16v11H4zM4 7l8 6 8-6" strokeLinejoin="round" />
            ) : (
              <>
                <circle cx="12" cy="8.5" r="3.5" />
                <path d="M5 19.5c1.2-3.3 3.9-5 7-5s5.8 1.7 7 5" strokeLinecap="round" />
              </>
            )}
          </svg>
        </span>
        <h1 className="font-display text-2xl font-bold">
          {inCodeStep ? "کد تأیید رو وارد کنید" : "ورود یا ساخت حساب"}
        </h1>
        <p className="mt-2 text-meta leading-7 text-[var(--fg-muted)]">
          {inCodeStep
            ? codeStepFor?.message
            : googleEmail !== null
              ? `برای وصل کردن گوگل${googleEmail ? ` (${googleEmail})` : ""}، فقط همین یه بار شماره موبایلتون رو تأیید کنید.`
              : "سفارش‌هایی که با این شماره ثبت کردید همه این‌جا جمع می‌شن."}
        </p>
      </div>

      {notice && (
        <p className="mb-5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] px-4 py-3 text-meta leading-7 text-[var(--fg-secondary)]" role="status">
          {notice}
        </p>
      )}

      {inCodeStep ? (
        <CodeStep
          phone={codeStepFor!.phone!}
          next={next}
          state={verifyState}
          action={verifyAction}
          pending={verifying}
          resendAction={requestAction}
          resending={requesting}
          resendIn={codeStepFor?.resendIn ?? 60}
          stamp={codeStepFor}
          resendError={codeState.step === "phone" ? codeState.error : undefined}
          onChangePhone={() => setCodeStepFor(null)}
        />
      ) : mode === "code" ? (
        <form action={requestAction} className="space-y-5" noValidate>
          <Field label="شماره موبایل" htmlFor="account-phone" error={codeState.step === "phone" ? codeState.error : undefined}>
            <Input
              id="account-phone"
              name="phone"
              type="tel"
              dir="ltr"
              inputMode="tel"
              autoComplete="tel"
              placeholder="09121234567"
              className="h-12 text-start font-mono text-base"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              invalid={Boolean(codeState.step === "phone" && codeState.error)}
              autoFocus
            />
          </Field>
          <Button type="submit" size="lg" className="w-full" loading={requesting}>
            دریافت کد تأیید
          </Button>
        </form>
      ) : (
        <form action={passAction} className="space-y-5" noValidate>
          <input type="hidden" name="next" value={next} />
          {(passState.error || codeState.step === "password") && (
            <p className="text-meta leading-7 text-[var(--danger-text)]" role="alert">
              {passState.error ?? codeState.error}
            </p>
          )}
          <Field label="شماره موبایل" htmlFor="account-phone-pass">
            <Input
              id="account-phone-pass"
              name="phone"
              type="tel"
              dir="ltr"
              inputMode="tel"
              autoComplete="username"
              placeholder="09121234567"
              className="h-12 text-start font-mono text-base"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </Field>
          <Field label="رمز" htmlFor="account-password">
            <Input id="account-password" name="password" type="password" dir="ltr" autoComplete="current-password" className="h-12 text-start" />
          </Field>
          <Button type="submit" size="lg" className="w-full" loading={signingIn}>
            ورود
          </Button>
        </form>
      )}

      {!inCodeStep && (
        <>
          {otpEnabled && (
            <button
              type="button"
              onClick={() => setMode(mode === "code" ? "password" : "code")}
              className="mt-4 w-full text-center text-meta font-medium text-[var(--fg-secondary)] transition-colors hover:text-[var(--brand)]"
            >
              {mode === "code" ? "رمز دارم، با رمز وارد می‌شم" : "ورود با کد پیامکی (رمز یادم رفته)"}
            </button>
          )}

          {googleEnabled && googleEmail === null && (
            <>
              <div className="my-6 flex items-center gap-3 text-micro text-[var(--fg-subtle)]">
                <span className="h-px flex-1 bg-[var(--border-hairline)]" />
                یا
                <span className="h-px flex-1 bg-[var(--border-hairline)]" />
              </div>
              <a
                href={`/api/account/google?next=${encodeURIComponent(next)}`}
                className="press flex h-12 w-full items-center justify-center gap-3 rounded-md border border-[var(--border-default)] bg-[var(--bg-elev-2)] text-sm font-medium text-[var(--fg-primary)] transition-colors hover:border-[var(--border-brand)]"
              >
                <GoogleMark />
                ورود با گوگل
              </a>
            </>
          )}

          <p className="mt-6 text-center text-micro leading-6 text-[var(--fg-muted)]">
            مشکلی در ورود دارید؟{" "}
            <a href={`tel:${siteConfig.contact.phonesRaw[0]}`} className="font-medium text-[var(--brand)] underline-offset-4 hover:underline">
              زنگ بزنید
            </a>
            {" "}یا{" "}
            <Link href="/contact" className="font-medium text-[var(--brand)] underline-offset-4 hover:underline">
              پیام بدید
            </Link>
          </p>

          <p className="mt-2 text-center text-micro leading-6 text-[var(--fg-subtle)] lg:hidden">
            با ورود، <Link href="/terms" className="underline underline-offset-4 hover:text-[var(--brand)]">قوانین سایت</Link> رو قبول می‌کنید.
          </p>
        </>
      )}
    </div>
  );
}

function CodeStep({
  phone,
  next,
  state,
  action,
  pending,
  resendAction,
  resending,
  resendIn,
  stamp,
  resendError,
  onChangePhone,
}: {
  phone: string;
  next: string;
  state: LoginState;
  action: (formData: FormData) => void;
  pending: boolean;
  resendAction: (formData: FormData) => void;
  resending: boolean;
  resendIn: number;
  stamp: unknown;
  resendError?: string;
  onChangePhone: () => void;
}) {
  const formRef = React.useRef<HTMLFormElement>(null);
  const [seconds, setSeconds] = React.useState(resendIn);

  /* هر بار کد تازه رفت، شمارش از نو */
  const [lastStamp, setLastStamp] = React.useState(stamp);
  if (lastStamp !== stamp) {
    setLastStamp(stamp);
    setSeconds(resendIn);
  }

  React.useEffect(() => {
    if (seconds <= 0) return;
    const timer = window.setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [seconds]);

  const error = ((state.identifier ?? state.phone) === phone ? state.error : undefined) ?? resendError;
  const canResend = seconds <= 0 || state.resendIn === 0;

  return (
    <div className="space-y-6">
      <form ref={formRef} action={action} className="space-y-6">
        <input type="hidden" name="identifier" value={phone} />
        <input type="hidden" name="next" value={next} />
        <OtpInput
          key={String(error)}
          length={OTP_LENGTH}
          name="code"
          invalid={Boolean(error)}
          disabled={pending}
          onComplete={() => formRef.current?.requestSubmit()}
        />
        {error && (
          <p className="text-center text-meta text-[var(--danger-text)]" role="alert">
            {error}
          </p>
        )}
        <Button type="submit" size="lg" className="w-full" loading={pending}>
          تأیید و ورود
        </Button>
      </form>

      <div className="flex items-center justify-between text-meta">
        <button type="button" onClick={onChangePhone} className="text-[var(--fg-secondary)] transition-colors hover:text-[var(--brand)]">
          تغییر شماره
        </button>
        <form action={resendAction}>
          <input type="hidden" name="identifier" value={phone} />
          {canResend ? (
            <button type="submit" disabled={resending} className="font-medium text-[var(--brand)] hover:underline disabled:opacity-50">
              پیامک نیومد؟ دوباره بفرست
            </button>
          ) : (
            <span className="num text-[var(--fg-subtle)]">ارسال دوباره تا {toFaDigits(seconds)} ثانیهٔ دیگه</span>
          )}
        </form>
      </div>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7Z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9Z" />
    </svg>
  );
}
