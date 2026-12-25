import Link from "next/link";

import { BrandMark } from "@/components/ui/brand-mark";
import { DrawOnView } from "@/components/motion/draw-on-view";
import { AmbientBackdrop } from "@/components/ui/ambient-backdrop";
import { DomainIcon } from "@/components/ui/icons";
import { PartArt } from "@/components/ui/part-art";
import { footerNav, siteConfig } from "@/config/site";
import { cn, currentJalaliYear, toFaDigits } from "@/lib/utils";
import type { SiteSettings } from "@/modules/settings/queries";

import { CopyChip } from "./copy-chip";
import { OpenStatus, SocialDock } from "./footer-parts";
import { FooterWordmark } from "./footer-wordmark";
import { NewsletterForm } from "./newsletter-form";

/** گوشی تلفن — جای لینکدین در داک شبکه‌ها */
const PHONE_PATH =
  "M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1L6.6 10.8Z";

/** نقشهٔ قطعه برای سرستون‌های لینک */
const COLUMN_ICONS = ["part:impeller", "part:seal", "part:pressure"];

const socialPaths: Record<string, string> = {
  instagram:
    "M12 2.2c3.2 0 3.6 0 4.9.07 1.2.05 1.8.25 2.2.42.6.22 1 .48 1.4.9.4.4.7.8.9 1.4.2.4.4 1 .4 2.2.1 1.3.1 1.7.1 4.9s0 3.6-.1 4.9c0 1.2-.2 1.8-.4 2.2-.2.6-.5 1-.9 1.4-.4.4-.8.7-1.4.9-.4.2-1 .4-2.2.4-1.3.1-1.7.1-4.9.1s-3.6 0-4.9-.1c-1.2 0-1.8-.2-2.2-.4-.6-.2-1-.5-1.4-.9-.4-.4-.7-.8-.9-1.4-.2-.4-.4-1-.4-2.2-.1-1.3-.1-1.7-.1-4.9s0-3.6.1-4.9c0-1.2.2-1.8.4-2.2.2-.6.5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.2 1-.4 2.2-.4C8.4 2.2 8.8 2.2 12 2.2Zm0 3.2a6.6 6.6 0 1 0 0 13.2 6.6 6.6 0 0 0 0-13.2Zm0 10.9a4.3 4.3 0 1 1 0-8.6 4.3 4.3 0 0 1 0 8.6Zm6.9-11.2a1.55 1.55 0 1 1-3.1 0 1.55 1.55 0 0 1 3.1 0Z",
  telegram:
    "M21.9 4.3 18.6 20c-.25 1.1-.9 1.37-1.83.85l-5.05-3.72-2.44 2.35c-.27.27-.5.5-1.02.5l.36-5.15 9.37-8.47c.4-.36-.09-.56-.63-.2L6.14 13.4l-4.98-1.56c-1.08-.34-1.1-1.08.23-1.6l19.47-7.5c.9-.33 1.69.2 1.4 1.56Z",
  whatsapp:
    "M17.5 14.4c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.65.07-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.47-1.75-1.64-2.05-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.6-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.01-1.04 2.47s1.06 2.87 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.63.71.22 1.36.19 1.87.12.57-.09 1.75-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35ZM12 2.2A9.7 9.7 0 0 0 3.6 16.8L2.2 21.8l5.15-1.35A9.7 9.7 0 1 0 12 2.2Zm0 17.75a8.05 8.05 0 0 1-4.1-1.12l-.3-.18-3.05.8.81-2.98-.19-.31A8.05 8.05 0 1 1 12 19.95Z",
  linkedin:
    "M4.98 3.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM3 9.5h4v11H3v-11Zm7 0h3.8v1.5h.06c.53-.95 1.83-1.95 3.76-1.95 4.02 0 4.76 2.5 4.76 5.76v5.69h-4v-5.05c0-1.2-.02-2.75-1.7-2.75-1.7 0-1.96 1.31-1.96 2.66v5.14h-4v-11Z",
};

/**
 * فوتر — الهام از «Footer With Newsletter» و «Giant Wordmark Footer» در 21st.dev.
 *
 * سه طبقه: کارت خبرنامه که روی لبهٔ بالای فوتر می‌نشیند، ستون‌های لینک و تماس،
 * و نام‌نشان غول‌پیکر که با نشانگر مسی می‌شود.
 */
export function SiteFooter({ settings }: { settings: SiteSettings }) {
  const year = currentJalaliYear();
  const { contact } = settings;

  return (
    <footer className="relative mt-24 border-t sm:mt-32 border-[var(--border-subtle)] bg-[var(--bg-elev-1)]">
      {/* کارت خبرنامه — نیمی بیرون از فوتر */}
      <div className="shell">
        <section
          aria-labelledby="newsletter-title"
          className="liquid-glass relative -mt-16 grid gap-4 overflow-hidden rounded-2xl p-4 grid-cols-1 sm:gap-8 sm:p-10 lg:grid-cols-[1.2fr_1fr] lg:items-center"
        >
          {/* همان پس‌زمینهٔ زندهٔ مسیِ هیرو، با پرده‌ای تیره تا متن خوانا بماند */}
          <AmbientBackdrop contained intensity={0.75} />
          <div aria-hidden className="newsletter-veil pointer-events-none absolute inset-0 -z-[5]" />
          <DrawOnView className="pointer-events-none absolute -bottom-24 -start-16 size-72 text-[var(--brand)] opacity-20 max-sm:hidden">
            <PartArt art="impeller" className="size-full" strokeWidth={0.8} />
          </DrawOnView>

          {/* موبایل: نشان پاکت کنار تیتر کوچک‌تر، فهرست مزایا فقط از sm به بالا */}
          <div className="relative flex flex-wrap items-center gap-3 sm:block">
            <span
              className="grid size-11 shrink-0 place-items-center rounded-xl border border-[var(--border-brand)] bg-[var(--brand-soft)] text-[var(--brand)] sm:hidden"
              aria-hidden
            >
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6">
                <rect x="3" y="5" width="18" height="14" rx="2.5" />
                <path d="m4 7 8 6 8-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <div className="min-w-0 flex-1 basis-0">
              <p className="eyebrow mb-1 text-base! leading-6 sm:mb-3 sm:text-sm!">خبرنامه</p>
              <h2 id="newsletter-title" className="font-display text-base font-bold leading-7 sm:text-3xl sm:leading-[1.5]">
                فهرست قیمت و قطعه‌های تازه، ماهی یک‌بار
              </h2>
            </div>
            <ul className="mt-4 hidden flex-wrap gap-x-5 gap-y-2 text-sm text-[var(--fg-muted)] sm:flex">
              {["به‌روزرسانی قیمت", "محصولات تازه", "نکته‌های عیب‌یابی"].map((item) => (
                <li key={item} className="inline-flex items-center gap-2">
                  <span className="size-1.5 rounded-full bg-[var(--brand)]" aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative">
            <NewsletterForm />
          </div>
        </section>
      </div>

      {/* نوار تماس — سه خانه با خط‌های نازک. روی موبایل نیست: شماره در کارت برند هست */}
      <div className="shell mt-12 max-sm:hidden">
        <ul className="grid overflow-hidden rounded-lg border border-[var(--border-subtle)] sm:grid-cols-3">
          <li className="border-b border-[var(--border-hairline)] p-5 sm:border-b-0 sm:border-e">
            <span className="block font-mono text-label text-[var(--fg-subtle)]">تلفن</span>
            <span className="mt-1.5 flex flex-col gap-1">
              {contact.phones.map((phone, i) => (
                <a
                  key={phone}
                  href={`tel:${contact.phonesRaw[i]}`}
                  className="num text-lg font-medium text-[var(--fg-primary)] transition-colors hover:text-[var(--brand)]"
                >
                  {phone}
                </a>
              ))}
            </span>
          </li>
          <li className="border-b border-[var(--border-hairline)] p-5 sm:border-b-0 sm:border-e">
            <span className="block font-mono text-label text-[var(--fg-subtle)]">ساعت کاری</span>
            <span className="mt-1.5 block text-sm leading-7 text-[var(--fg-secondary)]">{contact.workingHours}</span>
          </li>
          <li className="p-5">
            <span className="block font-mono text-label text-[var(--fg-subtle)]">نشانی</span>
            <span className="mt-1.5 block text-sm leading-7 text-[var(--fg-secondary)]">{contact.address}</span>
          </li>
        </ul>
      </div>

      <div className="shell grid gap-5 py-7 sm:gap-6 sm:py-12 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,2fr)] lg:gap-10">
        {/* کارت برند — شیشه‌ای، با نشانگر زندهٔ باز/بسته و داک شبکه‌ها */}
        <div className="flex flex-col gap-5">
          <div className="liquid-glass relative overflow-hidden rounded-2xl p-5 sm:p-6">
            <DrawOnView className="pointer-events-none absolute -bottom-10 -end-10 size-44 text-[var(--brand)] opacity-15">
              <PartArt art="impeller" className="size-full" strokeWidth={1} />
            </DrawOnView>

            <div className="relative flex items-center justify-between gap-3">
              <Link href="/" className="flex w-fit items-center gap-2.5">
                <BrandMark className="size-11 sm:size-12" />
                <span className="flex flex-col leading-none">
                  <span className="font-display text-xl font-extrabold">{settings.name}</span>
                  <span className="mt-1.5 font-mono text-[0.78rem] tracking-[0.18em] text-[var(--fg-subtle)]">
                    {siteConfig.latinName}
                  </span>
                </span>
              </Link>
            </div>

            <p className="relative mt-3 max-w-sm text-sm leading-7 text-[var(--fg-muted)] max-sm:hidden sm:mt-4">
              {settings.description}
            </p>

            <div className="relative mt-4 flex flex-wrap items-center gap-2 sm:mt-5">
              <OpenStatus />
              {contact.phones[0] && (
                <CopyChip
                  value={contact.phonesRaw[0] ?? contact.phones[0]}
                  display={contact.phones[0]}
                  label="کپی شماره تلفن"
                  fallbackHref={`tel:${contact.phonesRaw[0] ?? ""}`}
                />
              )}
            </div>
          </div>

          {/*
            لینکدین جایش را به تماس تلفنی داده: روی گوشی شماره‌گیر با شمارهٔ آماده
            باز می‌شود و فقط دکمهٔ تماس می‌ماند.
          */}
          <SocialDock
            items={siteConfig.social.map((s) =>
              s.icon === "linkedin"
                ? {
                    label: `تماس با ${contact.phones[0] ?? ""}`,
                    href: `tel:${contact.phonesRaw[0] ?? ""}`,
                    path: PHONE_PATH,
                  }
                : { label: s.label, href: s.href, path: socialPaths[s.icon] ?? "" },
            )}
          />
        </div>

        {/* ستون‌های لینک — روی خط‌های نازک با «+» در محل اتصال */}
        <div className="grid grid-cols-2 sm:grid-cols-3">
          {footerNav.map((column, ci) => (
            <nav
              key={column.title}
              aria-label={column.title}
              className={cn(
                "relative py-2 sm:px-6 sm:first:ps-0",
                ci > 0 && "sm:border-s sm:border-[var(--border-hairline)]",
                ci === 2 && "col-span-2 mt-3 border-t border-[var(--border-hairline)] pt-4 sm:col-span-1 sm:mt-0 sm:border-t-0 sm:pt-2",
              )}
            >
              {ci > 0 && <span className="rail-cross hidden sm:block" aria-hidden />}
              <div className="mb-2 flex items-center gap-2.5 sm:mb-5">
                <DomainIcon name={COLUMN_ICONS[ci]} className="size-7 text-[var(--brand)]" strokeWidth={6} />
                <h3 className="text-sm font-semibold text-[var(--fg-primary)]">{column.title}</h3>
              </div>
              <ul className={cn("space-y-0.5", ci === 2 && "max-sm:grid max-sm:grid-cols-2 max-sm:gap-x-4")}>
                {column.links.map((link, li) => (
                  <li key={link.href + link.title}>
                    <Link href={link.href} className="roll-link group flex items-center gap-2.5 py-1.5 text-meta">
                      <span className="w-5 shrink-0 font-mono text-label max-sm:hidden text-[var(--fg-subtle)] transition-colors group-hover:text-[var(--brand)]">
                        {toFaDigits(String(li + 1).padStart(2, "0"))}
                      </span>
                      <span className="roll-text">
                        <span className="roll-a">{link.title}</span>
                        <span className="roll-b" aria-hidden>
                          {link.title}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>

      {/* نام‌نشان غول‌پیکر */}
      <div className="max-sm:hidden">
        <FooterWordmark text={siteConfig.latinName.toUpperCase()} />
      </div>

      <div className="border-t border-[var(--border-hairline)]">
        <div className="shell flex flex-col items-center justify-between gap-3 py-5 text-xs text-[var(--fg-subtle)] sm:flex-row">
          <p>
            © {toFaDigits(year)} — تمام حقوق برای {siteConfig.legalName} محفوظ است.
          </p>
          <a
            href="#main"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] px-4 py-2 text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-brand)] hover:text-[var(--brand)]"
          >
            بازگشت به بالا
            <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <path d="M3 10l5-5 5 5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </a>
        </div>
      </div>
    </footer>
  );
}
