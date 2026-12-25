"use client";

import "./globals.css";

import { AppErrorState } from "@/components/site/app-error-state";

/**
 * مرز خطای ریشه.
 *
 * `error.tsx` فقط خطاهای درون صفحه‌ها را می‌گیرد؛ اگر خودِ layout ریشه خطا
 * بدهد (مثلاً هنگام ساخت متادیتا)، آن مرز هرگز رندر نمی‌شود و کاربر صفحهٔ
 * پیش‌فرض و بی‌سبک Next را می‌بیند. این فایل همان حالت را پوشش می‌دهد و چون
 * جایگزین layout می‌شود، باید خودش html و body را بسازد.
 *
 * همین وضعیت خطای مشترک را در ریشه هم نشان می‌دهد تا کاربر دلیل، کد قابل‌کپی
 * و راه ارتباط با پشتیبانی را از دست ندهد.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="fa" dir="rtl" data-theme="dark">
      <body>
        <AppErrorState
          error={error}
          reset={reset}
          title="سرویس فعلاً در دسترس نیست"
          description="ریشهٔ سایت نتوانست این صفحه را آماده کند. دلیل ثبت‌شده و کد پیگیری را پایین می‌بینید؛ اگر تکرار شد، همین گزارش را برای پشتیبانی بفرستید."
        />
      </body>
    </html>
  );
}
