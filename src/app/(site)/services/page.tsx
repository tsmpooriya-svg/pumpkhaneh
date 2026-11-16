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
    lead: "قبل از خرید، دقیقاً بدونید چی لازم دارید.",
    body: "قبل از خرید، مدل پمپ یا مشعل و مشخصات پلاک رو بفرستید تا قطعهٔ سازگار یا معادلش رو پیدا کنیم. برای منبع تحت فشار و پرشر سوئیچ، ارتفاع ساختمون و تعداد واحد کافیه.",
    points: ["تطبیق از روی پلاک", "پیشنهاد قطعه معادل", "مقایسه گزینه‌های هم‌رده", "انتخاب منبع و پرشر سوئیچ"],
  },
  {
    id: "design",
    icon: "pipe",
    title: "تطبیق با نمونه",
    lead: "قطعهٔ قبلی رو بیارید، معادلش رو پیدا می‌کنیم.",
    body: "بلبرینگ، سیل، پروانه یا کوپلینگ قبلی رو حضوری بیارید یا ابعادش رو بفرستید. با کولیس و جدول مشخصات، قطعهٔ هم‌اندازه‌ش رو از انبار پیدا می‌کنیم.",
    points: ["اندازه‌گیری با کولیس", "خواندن کد حک‌شده", "مقایسه جنس و ابعاد", "معرفی معادل موجود"],
  },
  {
    id: "installation",
    icon: "install",
    title: "نصب و راه‌اندازی",
    lead: "تحویل کالا پایان کار نیست.",
    body: "تیم فنی ما نصب مکانیکال و الکتریکال، هم‌محوری کوپلینگ، تنظیم پرشر سوئیچ و پیش‌شارژ منبع و تست عملکرد زیر بار واقعی رو انجام می‌ده. آخر کار هم نحوهٔ کار با دستگاه رو یادتون می‌دیم.",
    points: ["نصب مکانیکال و برقی", "تنظیم فشار و پیش‌شارژ", "تست عملکرد در بار واقعی", "آموزش بهره‌بردار"],
  },
  {
    id: "maintenance",
    icon: "support",
    title: "سرویس و نگهداری دوره‌ای",
    lead: "خرابی‌ای که از قبل پیش‌بینی بشه، ارزون تموم می‌شه.",
    body: "قرارداد سرویس دوره‌ای یعنی بازدید فصلی، تعویض به‌موقع مکانیکال سیل و بلبرینگ، اندازه‌گیری جریان موتور و ثبت روند استهلاک. برای مجموعه‌های حساس، سرویس اضطراری خارج از ساعت اداری هم داریم.",
    points: ["بازدید فصلی برنامه‌ریزی‌شده", "گزارش وضعیت تجهیزات", "تعویض پیشگیرانه قطعات", "سرویس اضطراری"],
  },
  {
    id: "parts",
    icon: "valve",
    title: "تأمین قطعات یدکی",
    lead: "حتی برای تجهیزاتی که از جای دیگه خریدید.",
    body: "مکانیکال سیل، بلبرینگ، پروانه، کوپلینگ، دیافراگم منبع و برد کنترل — با شماره فنی دقیق و امکان تطبیق با نمونه. اگه شماره فنی ندارید، عکس و مشخصات پلاک رو بفرستید.",
    points: ["تطبیق با نمونه فیزیکی", "قطعات اصلی نمایندگی", "ارسال سریع به شهرستان", "مشاوره تعویض"],
  },
  {
    id: "supply",
    icon: "certificate",
    title: "تأمین کالای خاص",
    lead: "کالای نایاب رو براتون پیدا می‌کنیم.",
    body: "اگه تجهیزی که لازم دارید توی کاتالوگ ما نیست، درخواست تأمین ثبت کنید. از طریق تأمین‌کننده‌ها و واردکننده‌ها، گزینهٔ اصل یا معادلش رو با قیمت و زمان تحویل مشخص بهتون می‌گیم.",
    points: ["جستجو در شبکه تأمین", "پیشنهاد کالای معادل", "اعلام زمان و قیمت شفاف", "پیگیری تا تحویل"],
  },
] as const;

export default async function ServicesPage() {
  const settings = await getSiteSettings();

  return (
    <>
      <PageHeader
        title="خدمات فنی و مهندسی"
        description="فروش تجهیزات فقط بخشی از کار ماست. چیزی که یه پروژه رو موفق می‌کنه انتخاب درست، اجرای درست و نگهداری درسته."
        crumbs={[{ name: "خدمات", href: "/services" }]}
      />

      <Section>
        <div className="shell space-y-6">
          {services.map((service, index) => (
            <Reveal key={service.id} delay={index * 60}>
              <article
                id={service.id}
                className="edge-lit grid gap-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] p-6 sm:p-8 lg:grid-cols-[auto_1fr_16rem] lg:items-start lg:gap-10"
              >
                <span className="grid size-14 shrink-0 place-items-center rounded-lg border border-[var(--border-brand)] bg-[var(--brand-soft)] text-[var(--brand)]">
                  <DomainIcon name={service.icon} className="size-7" />
                </span>

                <div className="min-w-0">
                  <span className="font-mono text-micro tracking-[0.2em] text-[var(--fg-subtle)]">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h2 className="mt-2 font-display text-xl font-bold">{service.title}</h2>
                  <p className="mt-1.5 text-sm font-medium text-[var(--brand)]">{service.lead}</p>
                  <p className="mt-4 text-sm leading-8 text-[var(--fg-muted)]">{service.body}</p>
                </div>

                <ul className="space-y-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elev-2)] p-4">
                  {service.points.map((point) => (
                    <li key={point} className="flex items-start gap-2.5 text-xs leading-6 text-[var(--fg-secondary)]">
                      <svg
                        viewBox="0 0 16 16"
                        className="mt-1 size-3.5 shrink-0 text-[var(--brand)]"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        aria-hidden
                      >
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
            title="در سراسر کشور در دسترسیم"
            description="به همهٔ استان‌ها ارسال داریم. نصب و سرویس حضوری توی استان‌های مرکزی انجام می‌شه و بقیهٔ استان‌ها با هماهنگی قبلی."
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
