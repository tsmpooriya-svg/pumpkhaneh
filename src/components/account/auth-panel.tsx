import { AmbientBackdrop } from "@/components/ui/ambient-backdrop";

/**
 * نیمهٔ تصویری صفحهٔ ورود — چیدمان از 21st.dev «Auth Section 1» (solaceui/auth-section-1).
 *
 * به خواست صاحب سایت، شیدرش همان پس‌زمینهٔ زندهٔ هیروست (MeshGradient مسی)،
 * با حالت «forge»: کمی گرم‌تر، با چرخش بیشتر و زاویهٔ دیگر تا تکرار عین هیرو نباشد.
 */
const POINTS = ["وضعیت هر استعلام و سفارش", "قیمتی که کارشناس اعلام کرده", "آدرس‌های ارسال"];

export function AuthPanel() {
  return (
    <div className="relative isolate hidden overflow-hidden lg:block">
      <AmbientBackdrop contained variant="forge" />
      {/* یه پرتو ملایم مسی از گوشه، که پنل از هیرو کمی متمایز شود */}
      <div
        className="pointer-events-none absolute inset-0 -z-[5]"
        style={{ background: "radial-gradient(70% 55% at 90% 5%, rgb(224 145 94 / 0.22), transparent 70%)" }}
        aria-hidden
      />

      <div className="relative flex h-full flex-col items-center justify-center p-10 text-center xl:p-12">
        <h2 className="font-display text-3xl font-bold text-[var(--fg-primary)] xl:text-4xl">حساب پمپ خانه</h2>
        <p className="mt-4 max-w-sm text-base leading-8 text-[var(--fg-secondary)]">
          هر چی با شمارهٔ موبایلتون ثبت کردید این‌جا می‌بینید:
        </p>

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
      </div>
    </div>
  );
}
