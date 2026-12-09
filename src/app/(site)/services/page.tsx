import type { Metadata } from "next";
import Link from "next/link";

import { Reveal } from "@/components/motion/reveal";
import { PageHeader } from "@/components/site/breadcrumb";
import { Section, SectionHeading } from "@/components/site/section";
import { DomainIcon } from "@/components/ui/icons";
import { pageMetadata } from "@/lib/seo";
import { getSiteSettings } from "@/modules/settings/queries";

export const metadata: Metadata = pageMetadata({
  title: "خدمات فنی و مهندسی",
  description:
    "قطعهٔ قبلی رو بیارید تا معادلش رو پیدا کنیم؛ مشاورهٔ انتخاب، قطعات یدکی پمپ و لوازم موتورخونه، و پیدا کردن کالای نایاب.",
  path: "/services",
});

const services = [
  {
    id: "consulting",
    icon: "gauge",
    title: "مشاوره و انتخاب تجهیزات",
    lead: "قبل از خرید بدونید دقیقاً چی لازم دارید.",
    body: "مدل پمپ یا مشعل رو بنویسید یا از خود دستگاه عکس بفرستید تا قطعهٔ سازگار یا معادلش رو پیدا کنیم. برای منبع تحت فشار و پرشر سوئیچ، ارتفاع ساختمون و تعداد واحد کافیه.",
    points: ["پیدا کردن قطعه از روی عکس دستگاه", "پیشنهاد قطعه معادل", "مقایسه گزینه‌های هم‌رده", "انتخاب منبع و پرشر سوئیچ"],
  },
  {
    id: "design",
    icon: "pipe",
    title: "معادل‌یابی قطعه",
    lead: "قطعهٔ قبلی رو بیارید، معادلش رو پیدا می‌کنیم.",
    body: "بلبرینگ، سیل، پروانه یا کوپلینگ قبلی رو حضوری بیارید یا ابعادش رو بفرستید. با کولیس و جدول مشخصات، قطعهٔ هم‌اندازه‌ش رو از انبار پیدا می‌کنیم.",
    points: ["اندازه‌گیری با کولیس", "خواندن کد حک‌شده", "مقایسه جنس و ابعاد", "معرفی معادل موجود"],
  },
  {
    id: "installation",
    icon: "install",
    title: "نصب و راه‌اندازی",
    lead: "اگه نخواید خودتون ببندید، ما میایم.",
    body: "نصب مکانیکی و برقی، هم‌محور کردن کوپلینگ، تنظیم پرشر سوئیچ و باد منبع، و آخرش یه دور تست با بار واقعی. موقع رفتن هم نشونتون می‌دیم دستگاه رو چطور چک کنید.",
    points: ["نصب مکانیکال و برقی", "تنظیم فشار و پیش‌شارژ", "تست عملکرد در بار واقعی", "آموزش کار با دستگاه"],
  },
  {
    id: "maintenance",
    icon: "support",
    title: "سرویس و نگهداری دوره‌ای",
    lead: "سیلی که سر وقت عوض بشه، موتور نمی‌سوزونه.",
    body: "هر فصل یه سر میایم، جریان موتور رو می‌گیریم، سیل و بلبرینگ رو قبل از اینکه کار دستتون بدن عوض می‌کنیم و همه‌ش رو یادداشت می‌کنیم که روند خرابی معلوم باشه. برای جاهایی که نمی‌تونن بی‌آب بمونن، خارج از ساعت کاری هم میایم.",
    points: ["بازدید فصلی برنامه‌ریزی‌شده", "گزارش وضعیت تجهیزات", "تعویض پیشگیرانه قطعات", "سرویس اضطراری"],
  },
  {
    id: "parts",
    icon: "valve",
    title: "تأمین قطعات یدکی",
    lead: "مهم نیست دستگاه رو از کجا خریدید.",
    body: "مکانیکال سیل، بلبرینگ، پروانه، کوپلینگ، دیافراگم منبع و برد کنترل، همه با شماره فنی. شماره فنی ندارید؟ عکس دستگاه یا خود قطعه کافیه.",
    points: ["پیدا کردن معادل از روی خود قطعه", "قطعات اصلی نمایندگی", "ارسال سریع به شهرستان", "مشاوره تعویض"],
  },
  {
    id: "supply",
    icon: "certificate",
    title: "تأمین کالای خاص",
    lead: "اگه توی کاتالوگ نیست، دنبالش می‌گردیم.",
    body: "بگید چی می‌خواید. از واردکننده‌ها و همکارهامون می‌پرسیم و اصلش یا معادلش رو با قیمت و زمان تحویل بهتون خبر می‌دیم.",
    points: ["پرس‌وجو از واردکننده‌ها", "پیشنهاد کالای معادل", "اعلام زمان و قیمت شفاف", "پیگیری تا تحویل"],
  },
] as const;

export default async function ServicesPage() {
  const settings = await getSiteSettings();

  return (
    <>
      <PageHeader
        title="خدمات فنی و مهندسی"
        description="بیشتر کار ما پیدا کردن قطعهٔ درسته. ولی اگه لازم باشه، نصب و سرویسش هم با خودمونه."
        crumbs={[{ name: "خدمات", href: "/services" }]}
      />

      {/* شبکهٔ سه‌ستونه به‌جای کارت‌های تمام‌عرض پشت سر هم، تا صفحه کوتاه بماند */}
      <Section>
        <div className="shell grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {services.map((service, index) => (
            <Reveal key={service.id} delay={(index % 3) * 70} className="h-full">
              <article
                id={service.id}
                className="edge-lit group flex h-full flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] p-5 transition-[border-color,box-shadow] duration-300 hover:border-[var(--border-brand)] hover:shadow-[var(--shadow-lg)] sm:p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="grid size-12 shrink-0 place-items-center rounded-lg border border-[var(--border-brand)] bg-[var(--brand-soft)] text-[var(--brand)]">
                    <DomainIcon name={service.icon} className="size-6" />
                  </span>
                  <span className="font-mono text-micro tracking-[0.2em] text-[var(--fg-subtle)]">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>

                <h2 className="mt-4 font-display text-lg font-bold">{service.title}</h2>
                <p className="mt-1 text-meta font-medium text-[var(--brand)]">{service.lead}</p>
                <p className="mt-3 text-meta leading-7 text-[var(--fg-muted)]">{service.body}</p>

                <ul className="mt-auto flex flex-wrap gap-1.5 pt-4">
                  {service.points.map((point) => (
                    <li
                      key={point}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-elev-2)] px-2.5 py-1 text-micro text-[var(--fg-secondary)]"
                    >
                      <svg viewBox="0 0 16 16" className="size-3 shrink-0 text-[var(--brand)]" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                        <path d="m3 8.5 3 3 7-7" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      {point}
                    </li>
                  ))}
                </ul>
              </article>
            </Reveal>
          ))}
        </div>
      </Section>

      <Section className="border-t border-[var(--border-hairline)] bg-[var(--bg-elev-1)]">
        <div className="shell">
          <SectionHeading
            eyebrow="پوشش خدمات"
            title="به همهٔ شهرها می‌فرستیم"
            description="قطعه رو به هر استانی می‌فرستیم. نصب و سرویس حضوری توی استان‌های مرکزیه؛ جاهای دیگه رو باید از قبل هماهنگ کنیم."
            align="center"
          />
          <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-3">
            <Link
              href="/contact"
              className="inline-flex h-12 items-center rounded-md bg-[var(--brand)] px-7 text-sm font-medium text-[var(--fg-on-brand)] transition-all duration-300 hover:bg-[var(--brand-hover)] hover:shadow-[var(--shadow-brand)]"
            >
              درخواست بازدید و مشاوره
            </Link>
            <a
              href={`tel:${settings.contact.phonesRaw[0]}`}
              className="inline-flex h-12 items-center rounded-md border border-[var(--border-default)] px-6 text-sm font-medium transition-all duration-300 hover:border-[var(--border-brand)] hover:text-[var(--brand)]"
            >
              <span className="num">{settings.contact.phones[0]}</span>
            </a>
          </div>
          <p className="mt-6 text-center text-xs text-[var(--fg-subtle)]">
            ساعات پاسخ‌گویی: {settings.contact.workingHours}
          </p>
        </div>
      </Section>
    </>
  );
}
