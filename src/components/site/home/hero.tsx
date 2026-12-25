import Link from "next/link";

import { TextCycle } from "@/components/motion/text-cycle";
import { DomainIcon } from "@/components/ui/icons";
import { toFaDigits } from "@/lib/utils";
import type { CategoryNode } from "@/modules/catalog/queries";
import type { SiteSettings } from "@/modules/settings/queries";

import { AmbientBackdrop } from "@/components/ui/ambient-backdrop";

import { HeroSearch } from "./hero-search";
import { MoltenImpeller } from "./molten-impeller";

/** علامت‌هایی که در خط اول تیتر می‌چرخند — «Text Cycle» از 21st.dev */
const SYMPTOMS = ["پمپ از کار افتاده؟", "مشعل روشن نمی‌شه؟", "از پمپ آب می‌چکه؟", "فن‌کوئل باد نمی‌زنه؟", "پکیج خرابه؟", "چیلر خاموش شده؟", "کولر گازی خنک نمی‌کنه؟"] as const;

/** دسته‌هایی که دور الکتروپمپ می‌گردند */
const ORBIT = ["bearing", "mechanical-seal", "coupling", "pressure-switch", "immersion-thermostat", "check-valve"];

/**
 * هیرو — «مس مذاب».
 *
 * یک لحظهٔ پررنگ: پروانهٔ پمپ با جنس مس مذاب (WebGL). بقیه آرام است: متن روی
 * زمینهٔ گرافیتی، خطوط اندازه‌گذاری نازک دور پروانه، و ریل گروه‌های کاتالوگ با
 * علامت‌های «+» در گوشه‌ها — امضای بصری سایت که در بخش‌های دیگر هم تکرار
 * می‌شود.
 *
 * اقدام اصلی جستجوست، چون بیشتر مراجعه‌کننده‌ها کد یا نام قطعه را از قبل
 * دارند. اقدام دوم تماس است: «عکس پلاک را بفرستید».
 */
export function Hero({ categories, settings }: { categories: CategoryNode[]; settings: SiteSettings }) {
  const total = categories.reduce((sum, c) => sum + c.productCount, 0);
  const leaves = Object.fromEntries(categories.flatMap((g) => g.children).map((c) => [c.slug, c]));
  const orbit = ORBIT.map((slug) => leaves[slug]).filter((c) => c !== undefined);

  return (
    <section
      className="hero hero-under-header relative isolate overflow-hidden border-b border-[var(--border-hairline)]"
    >
      {/* همان پس‌زمینهٔ زندهٔ پنل مدیریت (Mesh drift)، این‌جا فقط پشت هیرو */}
      <AmbientBackdrop
        foreground
        eager
        startAfterLoader
        contained
        className="[mask-image:linear-gradient(to_bottom,#000_65%,transparent)]"
      />
      <div className="blueprint absolute inset-0 -z-10 opacity-60" aria-hidden />

      <div className="relative z-10 shell grid items-center gap-5 pb-8 pt-5 sm:gap-8 sm:pb-10 sm:pt-14 lg:min-h-[calc(100svh-var(--header-h)-var(--topbar-h))] lg:grid-cols-[1.05fr_1fr] lg:gap-6 lg:pb-16 lg:pt-10">
        {/* متن */}
        <div className="relative z-10 order-2 lg:order-1">
          <div>
            <p className="mb-3 font-mono sm:mb-6 text-micro text-[var(--fg-subtle)]">
              <span className="text-[var(--brand)]">{toFaDigits(total)}</span> قطعه و تجهیز در{" "}
              {toFaDigits(categories.length)} گروه
            </p>
          </div>

          <h1 className="font-display text-display-1 font-extrabold [text-wrap:normal]">
            <span className="relative z-30 block min-h-[2.35em] max-w-full origin-center whitespace-normal min-[340px]:min-h-[1.2em] min-[340px]:w-fit min-[340px]:whitespace-nowrap">
              <TextCycle phrases={SYMPTOMS} />
            </span>
            <span className="block w-fit text-[var(--brand)]">
              قطعه‌ش رو داریم
            </span>
          </h1>

          <div>
            <p className="mt-3 max-w-[44ch] text-lead max-sm:text-sm max-sm:leading-7 sm:mt-6 text-[var(--fg-muted)]">
              بلبرینگ، مکانیکال سیل، پروانه و کوپلینگ تا ترموستات، رله مشعل و شیرآلات آذر.
              <span className="max-sm:hidden">
                {" "}
                کد فنی و مشخصات هر قطعه رو ببینید و آنلاین سفارش بدید.
              </span>
            </p>
          </div>

          <div className="relative z-20">
            <HeroSearch
              className="mt-5 max-w-xl sm:mt-9"
              groups={categories.map((c) => ({ slug: c.slug, name: c.name, icon: c.icon, count: c.productCount }))}
            />
          </div>

          <div>
            <p className="mt-4 text-meta sm:mt-5 text-[var(--fg-muted)]">
              کد قطعه رو نمی‌دونید؟{" "}
              <a
                href={`tel:${settings.contact.mobileRaw}`}
                className="font-medium text-[var(--fg-primary)] underline decoration-[var(--border-brand)] underline-offset-[6px] transition-colors hover:text-[var(--brand)]"
              >
                تماس بگیرید تا راهنماییتون کنیم
              </a>
            </p>
          </div>
        </div>

        {/* لحظهٔ اصلی */}
        <div className="relative order-1 lg:order-2">
          <figure className="orbit-stage relative mx-auto aspect-square w-[54%] max-w-[34rem] sm:w-full">
            <MoltenImpeller className="absolute inset-0" />

            {/* قطعه‌هایی که دور پروانه می‌گردند — «Orbiting Circles» از 21st.dev.
                با رفتن نشانگر روی شکل می‌ایستند تا بشود رویشان زد. */}
            <ul data-pause-offscreen className="orbit absolute inset-0" aria-label="دسته‌های پرطرفدار">
              {orbit.map((c, i) => (
                <li
                  key={c.id}
                  className="orbit-item"
                  style={{ "--a": `${(360 / orbit.length) * i}deg` } as React.CSSProperties}
                >
                  <Link
                    href={`/products?category=${c.slug}`}
                    title={c.name}
                    aria-label={c.name}
                    className="orbit-chip grid size-11 place-items-center rounded-full border border-[var(--border-default)] bg-[var(--bg-elev-1)] text-[var(--brand)] shadow-[var(--shadow-md)] transition-colors hover:border-[var(--border-brand)] hover:bg-[var(--brand-chip)] sm:size-14"
                  >
                    <DomainIcon name={c.icon} className="size-6 sm:size-8" />
                  </Link>
                </li>
              ))}
            </ul>

            {/* خطوط اندازه‌گذاری — حس برگهٔ نقشه، نه تزئین */}
            <svg viewBox="0 0 400 400" className="pointer-events-none absolute inset-0 size-full" fill="none" aria-hidden>
              <g stroke="var(--fg-subtle)" strokeWidth="0.75" opacity=".55">
                <circle cx="200" cy="200" r="186" strokeDasharray="2 6" />
                <path d="M200 6v28M200 366v28M6 200h28M366 200h28" />
                <path d="M44 384h312" />
                <path d="M44 376v16M356 376v16" />
              </g>
              <g fill="var(--fg-subtle)">
                <path d="M44 384l8-3v6zM356 384l-8-3v6z" />
              </g>
            </svg>
            <figcaption className="pointer-events-none absolute inset-x-0 -bottom-1 flex justify-center max-sm:hidden">
              <span dir="ltr" className="bg-[var(--bg-base)] px-3 font-mono text-label tracking-[0.18em] text-[var(--fg-subtle)]">
                ELECTROPUMP · 2900 RPM
              </span>
            </figcaption>
          </figure>
        </div>
      </div>

      {/* ریل گروه‌ها */}
      <nav aria-label="گروه‌های کاتالوگ" className="relative z-10 border-t border-[var(--border-hairline)]">
        {/* در دسکتاپ همهٔ گروه‌ها در یک ردیف؛ قبلاً با ۵ ستون، گروه ششم تنها به ردیف بعد می‌رفت */}
        <ul
          className="shell grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-[repeat(var(--rail-cols),minmax(0,1fr))]"
          style={{ "--rail-cols": categories.length } as React.CSSProperties}
        >
          {categories.map((group, i) => (
            <li key={group.id} className="rail-cell relative">
              <Link
                href={`/products?category=${group.slug}`}
                className="group flex h-full items-center gap-3 px-4 py-5 transition-colors duration-200 hover:bg-[var(--bg-elev-1)]"
              >
                <DomainIcon name={group.icon} className="size-9 shrink-0 text-[var(--fg-muted)] transition-colors group-hover:text-[var(--brand)]" />
                <span className="min-w-0">
                  <span className="line-clamp-2 block text-sm leading-snug font-medium text-[var(--fg-primary)] sm:truncate lg:line-clamp-2 lg:whitespace-normal">{group.name}</span>
                  <span className="mt-0.5 block font-mono text-micro text-[var(--fg-subtle)]">
                    {toFaDigits(String(i + 1).padStart(2, "0"))} · {toFaDigits(group.productCount)} کالا
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </section>
  );
}
