import Link from "next/link";

import { FooterWordmark } from "@/components/site/footer-wordmark";
import { AmbientBackdrop } from "@/components/ui/ambient-backdrop";

/**
 * نیمهٔ تصویری صفحهٔ ورود — چیدمان از 21st.dev «Auth Section 1» (solaceui/auth-section-1).
 *
 * به خواست صاحب سایت، شیدرش همان پس‌زمینهٔ زندهٔ هیروست (MeshGradient مسی)،
 * با حالت «forge»: کمی گرم‌تر، با چرخش بیشتر و زاویهٔ دیگر تا تکرار عین هیرو نباشد.
 */
const POINTS = ["پیگیری وضعیت سفارش", "قیمت سفارش‌هاتون", "ثبت و ویرایش آدرس"];

export function AuthPanel() {
  return (
    <div className="relative isolate hidden overflow-hidden lg:block">
      <AmbientBackdrop contained variant="forge" />
      {/* یه پرتو ملایم مسی از گوشه، که پنل از هیرو کمی متمایز شود */}
      <div
        className="pointer-events-none absolute inset-0 -z-[5]"
        style={{ background: "radial-gradient(70% 55% at 90% 5%, rgb(var(--brand-rgb, 224 145 94) / 0.22), transparent 70%)" }}
        aria-hidden
      />

      <div className="relative flex h-full flex-col items-center justify-center p-10 text-center xl:p-12">
        {/* همان نام‌نشان خط‌دور فوتر، با اندازهٔ پنل */}
        <div className="w-full [container-type:inline-size] [&_.wordmark]:!text-[clamp(1.75rem,11.5cqw,4.25rem)]">
          <FooterWordmark text="PUMPKHANEH" breathe />
        </div>
        <p className="mt-4 text-lg font-medium text-[var(--brand)]">ورود به حساب</p>

        <ul className="mt-6 flex w-full max-w-[18rem] flex-col gap-2.5">
          {POINTS.map((line) => (
            <li
              key={line}
              className="glass flex items-center gap-3 rounded-lg border border-[var(--border-subtle)] px-4 py-2.5 text-sm text-[var(--fg-secondary)]"
            >
              <svg viewBox="0 0 16 16" className="size-4 shrink-0 text-[var(--brand)]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                <path d="m3.5 8.5 3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {line}
            </li>
          ))}
        </ul>
        <p className="mt-5 text-micro leading-6 text-[var(--fg-subtle)]">
          با ورود، <Link href="/terms" className="underline underline-offset-4 hover:text-[var(--brand)]">قوانین سایت</Link> رو قبول می‌کنید.
        </p>
      </div>
    </div>
  );
}

/** نسخهٔ کوچک همان پنل برای موبایل، بالای فرم: نوار مسی با نام‌نشان */
export function AuthStrip() {
  return (
    <div className="relative isolate overflow-hidden border-b border-[var(--border-hairline)] lg:hidden">
      <AmbientBackdrop contained variant="forge" />
      <div className="relative px-6 py-5 [container-type:inline-size] [&_.wordmark]:!text-[clamp(1.6rem,11cqw,2.6rem)]">
        <FooterWordmark text="PUMPKHANEH" breathe />
      </div>
    </div>
  );
}
