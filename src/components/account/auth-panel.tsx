import { AmbientBackdrop } from "@/components/ui/ambient-backdrop";

/**
 * نیمهٔ تصویری صفحهٔ ورود — چیدمان از 21st.dev «Auth Section 1» (solaceui/auth-section-1).
 *
 * به خواست صاحب سایت، شیدرش همان پس‌زمینهٔ زندهٔ هیروست (MeshGradient مسی)،
 * با حالت «forge»: کمی گرم‌تر، با چرخش بیشتر و زاویهٔ دیگر تا تکرار عین هیرو نباشد.
 */
const POINTS = [
  "همهٔ استعلام‌ها و سفارش‌ها با یه شماره",
  "قیمتی که کارشناس داده همیشه جلوی چشمتون",
  "آدرس مغازه یه بار، برای همیشه",
];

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

      <div className="relative flex h-full flex-col justify-between p-10 xl:p-12">
        <p className="font-display text-4xl font-bold leading-[1.35] text-[var(--fg-primary)] xl:text-5xl xl:leading-[1.3]">
          قطعه رو پیدا کن،
          <br />
          <span className="text-[var(--brand)]">پیگیریش با ما.</span>
        </p>

        <ul className="space-y-2.5">
          {POINTS.map((line) => (
            <li
              key={line}
              className="glass flex w-fit items-center gap-3 rounded-lg border border-[var(--border-subtle)] px-4 py-2.5 text-sm text-[var(--fg-secondary)]"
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
