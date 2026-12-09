import type { Metadata } from "next";
import Link from "next/link";

import { Counter } from "@/components/motion/counter";
import { Reveal } from "@/components/motion/reveal";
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
    title: "اول کد، بعد قیمت",
    body: "تا مطمئن نشیم قطعه به دستگاهتون می‌خوره، فاکتور نمی‌زنیم. اگه کد رو نداریم، از روی عکس دستگاه یا خود قطعه درش میاریم.",
  },
  {
    icon: "certificate",
    title: "اگه نمی‌خوره، می‌گیم",
    body: "اگه قطعه‌ای که سراغش رو گرفتید به کارتون نمیاد، همون اول می‌گیم؛ حتی اگه یعنی فروشی در کار نباشه.",
  },
  {
    icon: "support",
    title: "بعد از خرید هم هستیم",
    body: "اگه قطعه جا نیفتاد یا سؤالی سر نصبش داشتید، زنگ بزنید. همون کسی که فروخته جوابتون رو می‌ده.",
  },
] as const;

const faqs = [
  {
    q: "چرا امکان پرداخت آنلاین ندارید؟",
    a: "چون قطعهٔ یدکی اگه یه میلی‌متر فرق داشته باشه، به درد نمی‌خوره و برگشت زدنش برای هر دو طرف دردسره. برای همین قبل از فروش یه بار سازگاری رو با هم چک می‌کنیم. پرداخت آنلاین رو بعداً برای کالاهای استاندارد راه می‌اندازیم.",
  },
  {
    q: "چرا قیمت بعضی محصولات نمایش داده نمی‌شه؟",
    a: "قیمت بعضی محصولات به مشخصات دقیق، تعداد و نرخ روز ارز بستگی داره و هر هفته جابه‌جا می‌شه. یه عدد ثابت اونجا بیشتر گمراه می‌کنه تا کمک. سفارش رو ثبت کنید، قیمت همون روز رو می‌گیم.",
  },
  {
    q: "بعد از ثبت سفارش، چقدر طول می‌کشه تا باهام تماس بگیرید؟",
    a: "اگه توی ساعت کاری ثبت کنید، معمولاً همون روز زنگ می‌زنیم و دیرش فردای کاری. کارتون فوریه؟ تلفن بزنید، زودتر به نتیجه می‌رسیم.",
  },
  {
    q: "کالاها گارانتی دارن؟",
    a: "اونایی که گارانتی دارن، مدتش توی صفحهٔ خود محصول نوشته شده. شماره سریال دستگاه رو هم توی فاکتور می‌نویسیم که بعداً دنبالش نگردید.",
  },
  {
    q: "برای شهرستان هم ارسال دارید؟",
    a: "بله، به همهٔ استان‌ها ارسال داریم. هزینه و زمان ارسال بسته به وزن، حجم و مقصد توی پیش‌فاکتور اعلام می‌شه.",
  },
  {
    q: "نصب هم انجام می‌دید؟",
    a: "توی استان‌های مرکزی خودمون میایم؛ برای بقیهٔ استان‌ها باید از قبل هماهنگ کنیم. جزئیاتش توی صفحهٔ خدمات هست.",
  },
] as const;

export default function AboutPage() {
  return (
    <>
      <PageHeader
        title={`درباره ${siteConfig.name}`}
        description={
          siteConfig.foundedYear
            ? `${siteConfig.legalName} از سال ${toFaDigits(siteConfig.foundedYear)} در حوزه تأمین قطعات پمپ، کنترل‌های تأسیساتی و لوازم موتورخونه کار می‌کنه.`
            : `${siteConfig.legalName} در حوزه تأمین قطعات پمپ، کنترل‌های تأسیساتی و لوازم موتورخونه کار می‌کنه.`
        }
        crumbs={[{ name: "درباره ما", href: "/about" }]}
      />

      {/* روایت */}
      <Section>
        <div className="shell grid gap-12 lg:grid-cols-[1.3fr_1fr] lg:gap-16">
          <Reveal>
            <div className="max-w-2xl space-y-5 text-sm leading-9 text-[var(--fg-secondary)]">
              <p>
                کار ما با یه انبار کوچیک قطعات یدکی پمپ شروع شد. خیلی‌ها اون موقع سراغمون می‌اومدن چون جای دیگه مکانیکال سیلی که بخوره پیدا نکرده بودن. از همون‌جا یاد گرفتیم <strong className="text-[var(--fg-primary)]">کار اصلی پیدا کردن قطعهٔ درسته، نه فروختن هر چی توی قفسه هست.</strong>
              </p>
              <p>
                الان از بلبرینگ و سیل تا رله مشعل و ترموستات و منبع تحت فشار توی کاتالوگ داریم، ولی روال همونه: اول می‌پرسیم دستگاهتون چیه، چه مدلیه و چه علامتی داره. بدون این‌ها هر پیشنهادی فقط یه حدسه.
              </p>
              <p>
                همکارهای ما خودشون پای پمپ و موتورخونه کار کردن. وقتی می‌گن یه قطعه توی شرایط شما دووم نمیاره، از روی کاتالوگ نمی‌گن.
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
            title="سؤال‌هایی که زیاد ازمون می‌پرسن"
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
