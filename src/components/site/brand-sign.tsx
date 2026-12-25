import Image from "next/image";

import { pal } from "@/lib/palette";
import { cn, toFaDigits } from "@/lib/utils";
import type { SiteSettings } from "@/modules/settings/queries";

import { OpenStatus } from "./footer-parts";

/**
 * تابلوی پمپ خانه — لوگوی کامل (خانه، پمپ، آب و نوشتهٔ PUMPKHANEH).
 *
 * تصویر زمینهٔ تیره دارد، پس تابلو در هر دو تم تیره می‌ماند؛ زمینهٔ دور لوگو در
 * خود فایل سیاه است و با screen محو می‌شود تا مستطیل عکس دیده نشود.
 */
const SCENE = pal("/brand/scene-copper.webp", "/brand/scene-blue.webp");

const PANEL =
  "brand-sign edge-lit relative isolate overflow-hidden rounded-3xl border border-[var(--border-default)] text-[var(--fg-primary)] shadow-[var(--shadow-lg)]";

function SignArt({ sizes, className, children }: { sizes: string; className?: string; children?: React.ReactNode }) {
  return (
    <div className={cn("relative aspect-[1090/550]", className)}>
      <Image
        src={SCENE}
        alt="لوگوی پمپ خانه: خانه‌ای با یک الکتروپمپ و فوارهٔ آب، بالای نوشتهٔ PUMPKHANEH"
        fill
        sizes={sizes}
        className="brand-sign-art object-cover"
      />
      {children}
    </div>
  );
}

/** جای هر نشانه روی تصویر، به درصد */
const PARTS = [
  { x: 27.5, y: 32.5, title: "خونه", body: "نشونهٔ ساختمون و موتورخونه؛ جایی که قطعات ما استفاده می‌شه." },
  { x: 60, y: 59, title: "پمپ", body: "محصول اصلی ما؛ پمپ و قطعات یدکیش مثل بلبرینگ، سیل و پروانه." },
  { x: 83.5, y: 36, title: "آب", body: "نتیجهٔ کار یه پمپ سالم: جریان آب." },
  { x: 6.9, y: 79, title: "لوله و قطره", body: "حرف P اول اسم پمپ خانه‌ست که به شکل لوله و قطرهٔ آب طراحی شده." },
] as const;

/** صفحهٔ «درباره ما»: لوگو مثل نقشهٔ فنی، با شماره روی هر قطعه */
export function BrandAnatomy() {
  return (
    <section data-theme="dark" aria-labelledby="brand-anatomy" className={PANEL}>
      <div className="grid items-center lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
        <SignArt sizes="(min-width: 1024px) 46rem, 100vw">
          {PARTS.map((part, i) => (
            <span
              key={part.title}
              aria-hidden
              data-pin={i + 1}
              className="brand-pin absolute grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-[var(--brand)] bg-[rgb(6_10_18/0.8)] text-xs font-bold text-[var(--brand)] sm:size-7"
              style={{ left: `${part.x}%`, top: `${part.y}%` }}
            >
              {toFaDigits(i + 1)}
            </span>
          ))}
        </SignArt>

        <div className="px-5 pb-6 sm:px-8 lg:py-8 lg:pe-10 lg:ps-2">
          <h2 id="brand-anatomy" className="font-display text-xl font-extrabold sm:text-2xl">
            معنی لوگوی پمپ خانه
          </h2>
          <ol className="mt-4 grid sm:grid-cols-2 sm:gap-x-6 lg:grid-cols-1">
            {PARTS.map((part, i) => (
              <li
                key={part.title}
                data-part={i + 1}
                className="brand-part flex gap-3 border-t border-[var(--border-hairline)] py-3"
              >
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border border-[var(--border-brand)] text-xs font-bold text-[var(--brand)]" aria-hidden>
                  {toFaDigits(i + 1)}
                </span>
                <div>
                  <h3 className="font-display text-sm font-bold">{part.title}</h3>
                  <p className="mt-0.5 text-meta leading-6 text-[var(--fg-muted)]">{part.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/** صفحهٔ «تماس با ما»: کارت ویزیت فروشگاه */
export function BrandCard({ settings }: { settings: SiteSettings }) {
  const { contact } = settings;
  const phone = contact.phones[0];

  return (
    <section data-theme="dark" aria-label={`کارت ویزیت ${settings.name}`} className={PANEL}>
      <div className="grid items-center md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <div className="order-2 px-5 pb-6 sm:px-8 md:order-1 md:py-8 lg:ps-10">
          <OpenStatus />
          <h2 className="mt-4 font-display text-xl font-extrabold sm:text-2xl lg:text-[1.75rem]">{settings.name}</h2>
          <p className="mt-2 max-w-sm text-sm leading-7 text-[var(--fg-muted)]">
            برای پیدا کردن قطعهٔ مناسب پمپ و موتورخونه با ما تماس بگیرید.
          </p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            {phone && (
              <a
                href={`tel:${contact.phonesRaw[0] ?? ""}`}
                className="inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-xl bg-[var(--brand)] px-4 sm:px-5 text-sm font-bold text-[var(--fg-on-brand)] transition-colors hover:bg-[var(--brand-hover)]"
              >
                تماس
                <span dir="ltr" className="num font-medium">{phone}</span>
              </a>
            )}
            <a
              href="#contact-form"
              className="inline-flex h-11 items-center rounded-xl border border-[var(--border-strong)] px-5 text-sm font-medium transition-colors hover:border-[var(--brand)] hover:text-[var(--brand)]"
            >
              نوشتن پیام
            </a>
          </div>
        </div>
        <SignArt sizes="(min-width: 768px) 40rem, 100vw" className="order-1 md:order-2" />
      </div>
    </section>
  );
}
