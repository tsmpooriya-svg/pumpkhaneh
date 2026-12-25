import type { Metadata } from "next";
import Link from "next/link";

import { Counter } from "@/components/motion/counter";
import { Reveal } from "@/components/motion/reveal";
import { BrandAnatomy } from "@/components/site/brand-sign";
import { PageHeader } from "@/components/site/breadcrumb";
import { Section, SectionHeading } from "@/components/site/section";
import { DomainIcon } from "@/components/ui/icons";
import { siteConfig } from "@/config/site";
import { pageMetadata } from "@/lib/seo";
import { toFaDigits } from "@/lib/utils";

export const metadata: Metadata = pageMetadata({
  title: "درباره ما",
  description: `${siteConfig.legalName} — فروشگاه قطعات پمپ، کنترل‌های تأسیساتی، لوازم موتورخانه و شیرآلات آذر.`,
  path: "/about",
});

const values = [
  {
    icon: "gauge",
    title: "بررسی قبل از فروش",
    body: "قبل از صدور فاکتور، کد و ابعاد قطعه رو با مدل دستگاهتون مقایسه می‌کنیم.",
  },
  {
    icon: "certificate",
    title: "راهنمایی درست",
    body: "اگه قطعه‌ای که انتخاب کردید برای دستگاهتون مناسب نباشه، قبل از خرید بهتون می‌گیم.",
  },
  {
    icon: "support",
    title: "پشتیبانی بعد از خرید",
    body: "اگه بعد از خرید دربارهٔ قطعه یا نصبش سؤالی داشتید، با ما تماس بگیرید.",
  },
] as const;

const faqs = [
  {
    q: "چرا امکان پرداخت آنلاین ندارید؟",
    a: "چون قبل از فروش باید مطمئن بشیم قطعه با دستگاه شما سازگاره. بعد از ثبت سفارش، قطعه و قیمت رو تلفنی با شما هماهنگ می‌کنیم.",
  },
  {
    q: "چرا قیمت بعضی محصولات نمایش داده نمی‌شه؟",
    a: "قیمت بعضی محصولات به مشخصات دقیق، تعداد و نرخ روز ارز بستگی داره و مرتب تغییر می‌کنه. سفارشتون رو ثبت کنید تا قیمت همون روز رو اعلام کنیم.",
  },
  {
    q: "بعد از ثبت سفارش، چقدر طول می‌کشه تا باهام تماس بگیرید؟",
    a: "معمولاً همون روز یا روز کاری بعد تماس می‌گیریم. اگه کارتون فوریه، تلفنی با ما تماس بگیرید.",
  },
  {
    q: "کالاها گارانتی دارن؟",
    a: "اگه کالایی گارانتی داشته باشه، مدتش توی صفحهٔ همون محصول نوشته شده.",
  },
  {
    q: "برای شهرستان هم ارسال دارید؟",
    a: "بله، به همهٔ استان‌ها ارسال داریم. هزینه و زمان ارسال بسته به وزن، حجم و مقصد توی پیش‌فاکتور اعلام می‌شه.",
  },
  {
    q: "نصب هم انجام می‌دید؟",
    a: "توی استان‌های مرکزی بله. برای بقیهٔ استان‌ها باید از قبل هماهنگ کنید. جزئیاتش توی صفحهٔ خدمات هست.",
  },
] as const;

export default function AboutPage() {
  return (
    <>
      <PageHeader
        title={`درباره ${siteConfig.name}`}
        description={
          siteConfig.foundedYear
            ? `${siteConfig.legalName} از سال ${toFaDigits(siteConfig.foundedYear)} فروشندهٔ قطعات پمپ، کنترل‌های تأسیساتی و لوازم موتورخونه.`
            : `فروشگاه قطعات پمپ، کنترل‌های تأسیساتی و لوازم موتورخونه.`
        }
        crumbs={[{ name: "درباره ما", href: "/about" }]}
      />

      {/* روایت */}
      <Section>
        <Reveal className="shell mb-12 sm:mb-16">
          <BrandAnatomy />
        </Reveal>

        <div className="shell grid gap-12 lg:grid-cols-[1.3fr_1fr] lg:gap-16">
          <Reveal>
            <div className="max-w-2xl space-y-5 text-sm leading-9 text-[var(--fg-secondary)]">
              <p>
                پمپ خانه فروشگاه قطعات یدکی پمپ، کنترل‌های تأسیساتی و لوازم موتورخونه‌ست. <strong className="text-[var(--fg-primary)]">هدفمون اینه که قطعه‌ای بخرید که واقعاً با دستگاهتون سازگاره.</strong>
              </p>
              <p>
                بلبرینگ، مکانیکال سیل، پروانه، رله مشعل، ترموستات و منبع تحت فشار بخشی از محصولات ماست. برای راهنمایی دقیق‌تر، مدل دستگاه و مشکلش رو بهمون بگید.
              </p>
              <p>
                کد فنی و مشخصات هر قطعه توی صفحهٔ محصول نوشته شده. اگه کد قطعه رو ندارید، عکس قطعه یا دستگاه رو بفرستید تا راهنماییتون کنیم.
              </p>
            </div>

            {siteConfig.stats.length > 0 && (
              <dl className="mt-10 grid grid-cols-2 gap-6 border-t border-[var(--border-hairline)] pt-8 sm:grid-cols-4">
                {siteConfig.stats.map((stat) => (
                  <div key={stat.label} className="flex flex-col-reverse">
                    <dt className="mt-2 text-meta leading-6 text-[var(--fg-muted)]">{stat.label}</dt>
                    <dd className="font-display text-[1.75rem] font-extrabold text-[var(--brand)]">
                      <Counter value={stat.value} suffix={stat.suffix} />
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </Reveal>

          <Reveal variant="scale" delay={140}>
            <section aria-labelledby="values-heading" className="space-y-4">
              {/* کارت‌ها h3 بودند و بالای سرشان هیچ h2ی نبود */}
              <h2 id="values-heading" className="sr-only">
                ارزش‌های ما
              </h2>
              {values.map((value) => (
                <div
                  key={value.title}
                  className="edge-lit flex gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] p-5"
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand)]">
                    <DomainIcon name={value.icon} className="size-5" />
                  </span>
                  <div>
                    <h3 className="font-display text-sm font-bold">{value.title}</h3>
                    <p className="mt-1.5 text-meta leading-7 text-[var(--fg-muted)]">{value.body}</p>
                  </div>
                </div>
              ))}
            </section>
          </Reveal>
        </div>
      </Section>

      {/* پرسش‌های متداول */}
      <Section id="faq" blueprint className="border-t border-[var(--border-hairline)] bg-[var(--bg-elev-1)]">
        <div className="shell">
          <SectionHeading
            eyebrow="پرسش‌های متداول"
            title="سؤال‌های پرتکرار"
            align="center"
          />

          <div className="mx-auto max-w-3xl space-y-3">
            {faqs.map((faq, index) => (
              <Reveal key={faq.q} delay={index * 50}>
                <details className="group rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] transition-colors duration-300 hover:border-[var(--border-brand)] open:border-[var(--border-brand)]">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 text-sm font-medium marker:content-none">
                    {faq.q}
                    <span className="grid size-7 shrink-0 place-items-center rounded-full border border-[var(--border-subtle)] text-[var(--brand)] transition-transform duration-400 [transition-timing-function:var(--ease-out-expo)] group-open:rotate-45">
                      <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                        <path d="M8 3.5v9M3.5 8h9" strokeLinecap="round" />
                      </svg>
                    </span>
                  </summary>
                  <div className="border-t border-[var(--border-hairline)] px-5 py-4 text-sm leading-8 text-[var(--fg-muted)]">
                    {faq.a}
                  </div>
                </details>
              </Reveal>
            ))}
          </div>

          <div className="mt-10 text-center">
            <p className="text-sm text-[var(--fg-muted)]">جواب سؤالتون رو پیدا نکردید؟</p>
            <Link
              href="/contact"
              className="mt-4 inline-flex h-11 items-center rounded-md bg-[var(--brand)] px-6 text-sm font-medium text-[var(--fg-on-brand)] transition-all duration-300 hover:bg-[var(--brand-hover)] hover:shadow-[var(--shadow-brand)]"
            >
              با ما تماس بگیرید
            </Link>
          </div>
        </div>
      </Section>
    </>
  );
}
