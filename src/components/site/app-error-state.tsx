"use client";

import * as React from "react";

import { siteConfig } from "@/config/site";

type AppError = Error & { digest?: string };

type AppErrorStateProps = {
  error: AppError;
  reset: () => void;
  title?: string;
  description?: string;
};

function errorCode(error: AppError): string {
  const digest = error.digest?.trim();
  if (digest) return digest;

  const source = `${error.name}:${error.message}`;
  let hash = 0;
  for (let index = 0; index < source.length; index += 1) {
    hash = (hash * 31 + source.charCodeAt(index)) | 0;
  }
  return `ERR-${Math.abs(hash).toString(36).toUpperCase().padStart(6, "0").slice(0, 10)}`;
}

function readableReason(error: AppError): string {
  const raw = error.message?.replace(/\s+/g, " ").trim();
  if (!raw || raw === "NEXT_REDIRECT" || raw === "NEXT_NOT_FOUND" || raw.startsWith("Invariant")) {
    return "پاسخ کامل از سرویس این بخش دریافت نشد؛ ممکن است اتصال، نشست کاربری یا داده‌های موردنیاز قطع شده باشد.";
  }
  return raw.slice(0, 280);
}

function buildErrorReport(error: AppError, code: string, reason: string): string {
  return [
    "گزارش خطای پمپ‌خانه",
    `کد خطا: ${code}`,
    `دلیل: ${reason}`,
    `صفحه: ${window.location.href}`,
    `زمان: ${new Date().toISOString()}`,
    error.name ? `نوع خطا: ${error.name}` : "",
    error.message ? `جزئیات فنی: ${error.message}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export function AppErrorState({ error, reset, title = "یه خطایی پیش اومد", description }: AppErrorStateProps) {
  const [copied, setCopied] = React.useState(false);
  const code = errorCode(error);
  const reason = readableReason(error);
  const phone = siteConfig.contact.phones[0];
  const phoneRaw = siteConfig.contact.phonesRaw[0];
  const whatsapp = siteConfig.social.find((item) => item.icon === "whatsapp")?.href;

  const copyError = React.useCallback(async () => {
    const report = buildErrorReport(error, code, reason);
    try {
      await navigator.clipboard.writeText(report);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = report;
      textarea.setAttribute("readonly", "true");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      textarea.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  }, [code, error, reason]);

  React.useEffect(() => {
    console.error("[app] خطای قابل‌نمایش:", error);
  }, [error]);

  return (
    <main
      className="relative isolate flex min-h-dvh items-center justify-center overflow-hidden bg-[#0b0b0c] px-4 py-8 text-[#f4f1ec] sm:px-6"
      dir="rtl"
      role="alert"
    >
      <div
        aria-hidden
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: "var(--scene-dark, url('/images/backgrounds/ambient-copper-dark.png'))" }}
      />
      <div aria-hidden className="absolute inset-0 bg-[#0b0b0c]/60 backdrop-blur-[2px]" />
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_50%_25%,transparent_0%,#0b0b0c_82%)] opacity-80" />

      <section className="relative z-10 w-full max-w-xl rounded-[28px] border border-white/15 bg-[#111113]/80 p-6 shadow-[0_24px_90px_rgb(0_0_0_/_0.42)] backdrop-blur-2xl sm:p-9">
        <div className="flex flex-col items-center text-center">
          <span className="grid size-16 place-items-center rounded-full border border-[color-mix(in_oklab,var(--danger)_60%,transparent)] bg-[color-mix(in_oklab,var(--danger-soft)_75%,transparent)] text-[#ffb0a7] shadow-[0_0_0_8px_rgb(224_42_30_/_0.06)]">
            <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
              <path d="M12 8v5M12 16.5h.01" strokeLinecap="round" />
              <circle cx="12" cy="12" r="9" />
            </svg>
          </span>

          <p className="mt-5 text-micro font-medium tracking-[0.16em] text-[color:var(--err-a,#e99a61)]">PUMPKHANEH / ERROR</p>
          <h1 className="mt-3 font-display text-2xl font-bold text-[#fffaf4]">{title}</h1>
          <p className="mt-3 max-w-lg text-sm leading-8 text-[#d3c7bd]">
            {description ?? "این بخش فعلاً کامل باز نشد. دلیل ثبت‌شده را پایین می‌بینید؛ می‌توانید کد خطا را کپی کنید و برای پشتیبانی بفرستید."}
          </p>
        </div>

        <div className="mt-6 rounded-2xl border border-white/10 bg-black/20 px-4 py-3.5 text-right">
          <p className="text-micro font-medium text-[color:var(--err-a,#eea16c)]">دلیل باز نشدن</p>
          <p className="mt-1.5 break-words text-sm leading-7 text-[#eee5dd]">{reason}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-micro text-[#a99d94]">
            <span>کد خطا:</span>
            <code dir="ltr" className="rounded-md border border-white/10 bg-black/25 px-2 py-0.5 font-mono text-[#eee5dd]">{code}</code>
          </div>
          <details className="mt-3 text-micro text-[#a99d94]">
            <summary className="cursor-pointer select-none transition-colors hover:text-[color:var(--err-a,#f1a36c)]">جزئیات فنی برای پشتیبانی</summary>
            <code dir="ltr" className="mt-2 block max-h-24 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-black/25 p-2 text-left font-mono text-[11px] leading-5 text-[#c8bbb2]">
              {error.message || "No additional error message"}
            </code>
          </details>
        </div>

        <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[color:var(--err-a,#ed9a61)] px-5 text-sm font-bold text-[color:var(--err-ink,#24130c)] transition-[background-color,box-shadow,transform] hover:bg-[color:var(--err-b,#f4ad7c)] hover:shadow-[0_12px_30px_rgb(var(--err-glow,224_92_35)_/_0.24)] active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--err-a,#f0a16c)] focus-visible:ring-offset-2 focus-visible:ring-offset-[#111113]"
          >
            تلاش دوباره
          </button>
          <button
            type="button"
            onClick={() => void copyError()}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-5 text-sm font-medium text-[#f1e7df] transition-[background-color,border-color,color] hover:border-[color:var(--err-a,#e99a61)]/60 hover:bg-[color:var(--err-a,#e99a61)]/10 hover:text-[color:var(--err-c,#ffc49b)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--err-a,#f0a16c)] focus-visible:ring-offset-2 focus-visible:ring-offset-[#111113]"
          >
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
              <rect x="8" y="8" width="11" height="11" rx="2" />
              <path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" />
            </svg>
            {copied ? "کد خطا کپی شد" : "کپی گزارش خطا"}
          </button>
        </div>

        <div className="mt-6 border-t border-white/10 pt-5 text-center">
          <p className="text-micro text-[#b8aaa0]">اگر دوباره تکرار شد، مستقیم با ما در ارتباط باشید:</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <a
              href={`tel:${phoneRaw}`}
              dir="rtl"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[color:var(--err-a,#e99a61)]/35 bg-[color:var(--err-a,#e99a61)]/10 px-3.5 text-micro font-medium text-[color:var(--err-c,#ffc49b)] transition-colors hover:border-[color:var(--err-a,#e99a61)]/70 hover:bg-[color:var(--err-a,#e99a61)]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--err-a,#f0a16c)]"
            >
              <span aria-hidden>☎</span>
              تماس با پشتیبانی
              <span dir="ltr" className="font-mono text-[11px] text-[color:var(--err-c,#d7b6a0)]">{phone}</span>
            </a>
            {whatsapp && (
              <a
                href={whatsapp}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#8ecaa1]/30 bg-[#8ecaa1]/10 px-3.5 text-micro font-medium text-[#b9e2c4] transition-colors hover:border-[#8ecaa1]/70 hover:bg-[#8ecaa1]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ecaa1]"
              >
                <span aria-hidden>◌</span>
                ارتباط در واتساپ
              </a>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
