import Link from "next/link";

import { DrawOnView } from "@/components/motion/draw-on-view";
import { DomainIcon, Logomark } from "@/components/ui/icons";
import { PartArt } from "@/components/ui/part-art";
import { footerNav, siteConfig } from "@/config/site";
import { cn, currentJalaliYear, toFaDigits } from "@/lib/utils";
import type { SiteSettings } from "@/modules/settings/queries";

import { CopyChip } from "./copy-chip";
import { OpenStatus, SocialDock } from "./footer-parts";
import { FooterWordmark } from "./footer-wordmark";
import { NewsletterForm } from "./newsletter-form";
import { PHONE_PATH, SOCIAL_PATHS } from "./social-icons";

/** نقشهٔ قطعه برای سرستون‌های لینک */
const COLUMN_ICONS = ["part:impeller", "part:seal", "part:pressure"];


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
    <footer className="relative mt-32 border-t border-[var(--border-subtle)] bg-[var(--bg-elev-1)]">
      {/* کارت خبرنامه — نیمی بیرون از فوتر */}
      <div className="shell">
        <section
          aria-labelledby="newsletter-title"
          className="cross-tl cross-br relative -mt-16 grid gap-8 overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-elev-2)] p-6 shadow-[var(--shadow-lg)] sm:p-10 lg:grid-cols-[1.2fr_1fr] lg:items-center"
        >
          <DrawOnView className="pointer-events-none absolute -bottom-24 -start-16 size-72 text-[var(--brand)] opacity-20 max-sm:hidden">
            <PartArt art="impeller" className="size-full" strokeWidth={0.8} />
          </DrawOnView>

          <div className="relative">
            <p className="eyebrow mb-3">خبرنامه</p>
            <h2 id="newsletter-title" className="font-display text-2xl font-bold leading-10 sm:text-3xl sm:leading-[1.5]">
              فهرست قیمت و قطعه‌های تازه، ماهی یک‌بار
            </h2>
            <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[var(--fg-muted)]">
              {["به‌روزرسانی قیمت", "اقلام تازه‌وارد", "نکته‌های عیب‌یابی"].map((item) => (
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

      <div className="shell grid gap-6 py-12 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,2fr)] lg:gap-10">
        {/* کارت برند — شیشه‌ای، با نشانگر زندهٔ باز/بسته و داک شبکه‌ها */}
        <div className="flex flex-col gap-5">
          <div className="liquid-glass relative overflow-hidden rounded-2xl p-6">
            <DrawOnView className="pointer-events-none absolute -bottom-10 -end-10 size-44 text-[var(--brand)] opacity-15">
              <PartArt art="impeller" className="size-full" strokeWidth={1} />
            </DrawOnView>

            <div className="relative flex items-center justify-between gap-3">
              <Link href="/" className="flex w-fit items-center gap-2.5">
                <Logomark className="size-11 text-[var(--brand)]" />
                <span className="flex flex-col leading-none">
                  <span className="font-display text-xl font-extrabold">{settings.name}</span>
                  <span className="mt-1 font-mono text-label tracking-[0.22em] text-[var(--fg-subtle)]">
                    {siteConfig.latinName}
                  </span>
                </span>
              </Link>
            </div>

            <p className="relative mt-4 max-w-sm text-sm leading-7 text-[var(--fg-muted)]">{settings.description}</p>

            <div className="relative mt-5 flex flex-wrap items-center gap-2">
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
            فقط حساب‌هایی که مدیر در «تنظیمات › شبکه‌های اجتماعی» ثبت کرده، به‌علاوهٔ
            دکمهٔ تماس تلفنی که همیشه هست. پیش‌تر لینک صفحهٔ اصلی هر شبکه نمایش
            داده می‌شد که به حساب هیچ‌کس نمی‌رسید.
          */}
          <SocialDock
            items={[
              ...settings.social.map((s) => ({ label: s.label, href: s.href, path: SOCIAL_PATHS[s.icon] ?? "" })),
              {
                label: `تماس با ${contact.phones[0] ?? ""}`,
                href: `tel:${contact.phonesRaw[0] ?? ""}`,
                path: PHONE_PATH,
              },
            ]}
          />

          {/* نمادهای اعتماد — فقط وقتی مدیر شناسه‌شان را ثبت کرده باشد */}
          {(settings.trust.enamad || settings.trust.samandehi) && (
            <div className="flex flex-wrap items-center gap-3" aria-label="نمادهای اعتماد">
              {settings.trust.enamad && (
                <a
                  href={settings.trust.enamad.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  referrerPolicy="origin"
                  className="grid size-[5.5rem] place-items-center rounded-xl border border-[var(--border-subtle)] bg-white p-1.5 transition-colors hover:border-[var(--border-brand)]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- نشان اینماد باید مستقیم از دامنهٔ خودش بارگذاری شود */}
                  <img
                    src={settings.trust.enamad.image}
                    alt="نماد اعتماد الکترونیکی"
                    referrerPolicy="origin"
                    className="size-full object-contain"
                    loading="lazy"
                  />
                </a>
              )}
              {settings.trust.samandehi && (
                <a
                  href={settings.trust.samandehi.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  referrerPolicy="origin"
                  className="grid size-[5.5rem] place-items-center rounded-xl border border-[var(--border-subtle)] bg-white p-1.5 transition-colors hover:border-[var(--border-brand)]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- نشان ساماندهی باید مستقیم از دامنهٔ خودش بارگذاری شود */}
                  <img
                    src={settings.trust.samandehi.image}
                    alt="نشان ساماندهی"
                    referrerPolicy="origin"
                    className="size-full object-contain"
                    loading="lazy"
                  />
                </a>
              )}
            </div>
          )}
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
                ci === 2 && "col-span-2 mt-6 border-t border-[var(--border-hairline)] pt-6 sm:col-span-1 sm:mt-0 sm:border-t-0 sm:pt-2",
              )}
            >
              {ci > 0 && <span className="rail-cross hidden sm:block" aria-hidden />}
              <div className="mb-5 flex items-center gap-2.5">
                <DomainIcon name={COLUMN_ICONS[ci]} className="size-7 text-[var(--brand)]" strokeWidth={6} />
                <h3 className="text-sm font-semibold text-[var(--fg-primary)]">{column.title}</h3>
              </div>
              <ul className={cn("space-y-0.5", ci === 2 && "max-sm:grid max-sm:grid-cols-2 max-sm:gap-x-4")}>
                {column.links.map((link, li) => (
                  <li key={link.href + link.title}>
                    <Link href={link.href} className="roll-link group flex items-center gap-2.5 py-1.5 text-meta">
                      <span className="w-5 shrink-0 font-mono text-label text-[var(--fg-subtle)] transition-colors group-hover:text-[var(--brand)]">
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
      <FooterWordmark text={siteConfig.latinName.toUpperCase()} />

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
