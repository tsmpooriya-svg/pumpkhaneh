import type { Metadata } from "next";
import Link from "next/link";

import { Reveal } from "@/components/motion/reveal";
import { PageHeader } from "@/components/site/breadcrumb";
import { Section } from "@/components/site/section";
import { pageMetadata } from "@/lib/seo";
import { toFaDigits } from "@/lib/utils";
import { onlinePaymentEnabled } from "@/modules/orders/lookup";
import { getSiteSettings } from "@/modules/settings/queries";

export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({
  title: "شرایط و قوانین",
  description:
    "شرایط استفاده از سایت به زبون ساده: استعلام و سفارش، قیمت، ارسال، گارانتی و اینکه با اطلاعاتتون چی کار می‌کنیم.",
  path: "/terms",
});

/**
 * صفحه «شرایط و قوانین».
 *
 * ⚠️ این متن عمداً فقط چیزهایی را توضیح می‌دهد که همین حالا در سایت قابل
 * مشاهده و درست است: فرآیند استعلام‌محور، نبود پرداخت آنلاین، اینکه گارانتی
 * هر کالا در صفحه خودش نوشته می‌شود و هزینه ارسال در پیش‌فاکتور اعلام می‌گردد.
 *
 * هیچ ادعای حقوقی یا شرکتی ساختگی اینجا نوشته نشده — شماره ثبت، مرجع رسیدگی
 * به اختلاف، مهلت انصراف و نشانی حقوقی همگی به داده واقعی نیاز دارند و تا
 * زمان تأمین آن‌ها، در کادر هشدار بالای صفحه به‌صورت آشکار علامت خورده‌اند.
 * فهرست کامل در LAUNCH-CHECKLIST.md آمده است.
 */

type Clause = { title: string; body: string[] };

function buildClauses(opts: { paymentEnabled: boolean; returnDays: number | null }): Clause[] {
  return [
  {
    title: "۱. دامنه این شرایط",
    body: [
      "این شرایط مربوط به استفادهٔ شما از سایت پمپ خانه و ثبت استعلام یا سفارش از طریق اونه. با استفاده از سایت، یعنی این شرایط رو قبول دارید.",
      "قرارداد فروش هر سفارش یه سند جداست: پیش‌فاکتوری که بعد از بررسی درخواستتون صادر می‌شه و براتون می‌فرستیم. اگه چیزی توی پیش‌فاکتور با این صفحه فرق داشت، ملاک پیش‌فاکتوره.",
    ],
  },
  {
    title: "۲. اطلاعات محصولات",
    body: [
      "مشخصات فنی هر کالا رو از کاتالوگ سازنده‌ش برداشتیم. سازنده‌ها گاهی بدون خبر قبلی مشخصات رو عوض می‌کنن؛ برای همین قبل از سفارش، مشخصات نهایی توی پیش‌فاکتور تأیید می‌شه.",
      "عکس‌های محصولات برای معرفی‌ان و ممکنه با کالایی که دستتون می‌رسه یه کم فرق داشته باشن.",
      "اگه کالایی گارانتی داشته باشه، مدت و شرایطش توی صفحهٔ همون محصول نوشته شده.",
    ],
  },
  {
    title: "۳. قیمت و استعلام",
    body: [
      "بعضی کالاها قیمتشون روی سایته و بعضی «استعلامی»ان. قیمت کالاهای استعلامی به مشخصات دقیق، تعداد سفارش و شرایط تأمین بستگی داره و بعد از بررسی کارشناس اعلام می‌شه.",
      "قیمت‌هایی که روی سایت می‌بینید برای اطلاع‌ان و تعهد فروش نمیارن. قیمت قطعی همون عددیه که توی پیش‌فاکتور میاد و تا مهلتی که همون‌جا نوشته شده معتبره.",
      opts.paymentEnabled
        ? "هر سفارش قبل از نهایی شدن یه بررسی فنی رو پشت سر می‌ذاره. بعد از صدور پیش‌فاکتور، می‌تونید از صفحهٔ «پیگیری سفارش» از طریق درگاه زرین‌پال پرداختش کنید؛ با پرداخت، سفارش قطعی می‌شه."
        : "روی این سایت پرداخت آنلاین نداریم. هر سفارش قبل از نهایی شدن، یه بررسی فنی رو پشت سر می‌ذاره و روش پرداخت رو کارشناس فروش هماهنگ می‌کنه.",
    ],
  },
  {
    title: "۴. ثبت سفارش",
    body: [
      "بعد از ثبت درخواست، کارشناس فروش برای بررسی مشخصات و تأیید موجودی باهاتون تماس می‌گیره. فقط ثبت درخواست توی سایت به این معنی نیست که سفارش قطعی شده.",
      "اگه کالایی که خواستید به کارتون نخوره، یه گزینهٔ جایگزین پیشنهاد می‌دیم.",
    ],
  },
  {
    title: "۵. ارسال و تحویل",
    body: [
      "هزینه و زمان تقریبی ارسال، بسته به وزن، حجم و مقصد، توی پیش‌فاکتور میاد.",
      "زمان‌های تأمینی که اعلام می‌کنیم تخمینی‌ان و به موجودی سازنده یا واردکننده بستگی دارن. اگه زمان تحویل عوض بشه، بهتون خبر می‌دیم.",
      "موقع تحویل، سالم بودن ظاهر کالا رو خودتون چک کنید. اگه توی حمل آسیب دیده، همون موقع تحویل بهمون بگید.",
    ],
  },
  ...(opts.returnDays
    ? [
        {
          title: "۵-۱. انصراف از خرید",
          body: [
            `تا ${toFaDigits(opts.returnDays)} روز بعد از تحویل می‌تونید از خرید انصراف بدید. شرایط دقیق برگشت کالا (مثل سالم بودن بسته‌بندی و هزینهٔ ارسال برگشت) پیش از قطعی شدن سفارش توی پیش‌فاکتور نوشته می‌شه.`,
          ],
        },
      ]
    : []),
  {
    title: "۶. حریم خصوصی",
    body: [
      "اطلاعاتی که توی فرم‌ها وارد می‌کنید فقط برای جواب دادن به همون درخواست و پیگیری سفارش استفاده می‌شه و به کسی فروخته نمی‌شه. جزئیات کامل در صفحهٔ «حریم خصوصی» اومده.",
    ],
  },
  {
    title: "۷. مالکیت محتوا",
    body: [
      "متن‌ها، عکس‌ها، نقشه‌ها و مقاله‌های این سایت مال پمپ خانه‌ان، مگه اینکه منبع دیگه‌ای کنارشون نوشته شده باشه. بازنشرشون با ذکر منبع اشکالی نداره.",
      "اسم و نشان برندهای کاتالوگ مال صاحبان همون برندهاست و فقط برای معرفی کالا ازشون استفاده می‌کنیم.",
    ],
  },
  {
    title: "۸. تغییر این شرایط",
    body: [
      "این شرایط ممکنه کم‌کم به‌روز بشه. نسخهٔ معتبر همونیه که موقع ثبت درخواستتون روی این صفحه بوده.",
    ],
  },
  ];
}

export default async function TermsPage() {
  const [settings, paymentEnabled] = await Promise.all([getSiteSettings(), onlinePaymentEnabled()]);
  const clauses = buildClauses({ paymentEnabled, returnDays: settings.legal.returnDays });
  const { legal } = settings;

  return (
    <>
      <PageHeader
        title="شرایط و قوانین"
        description="خلاصهٔ اینکه سایت چطور کار می‌کنه: از ثبت استعلام تا تحویل کالا، و اینکه با اطلاعاتتون چی کار می‌کنیم."
        crumbs={[{ name: "شرایط و قوانین", href: "/terms" }]}
      />

      <Section>
        <div className="shell">
          <div className="mx-auto max-w-3xl">
            {/* اطلاعات ثبتی — فقط وقتی مدیر در «تنظیمات › اطلاعات حقوقی» واردشان کرده */}
            {(legal.companyName || legal.registrationNo || legal.nationalId) && (
              <Reveal>
                <dl className="mb-10 grid gap-px overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--border-hairline)] sm:grid-cols-3">
                  {[
                    { label: "نام ثبتی", value: legal.companyName },
                    { label: "شماره ثبت", value: legal.registrationNo },
                    { label: "شناسه ملی", value: legal.nationalId },
                  ]
                    .filter((row) => row.value)
                    .map((row) => (
                      <div key={row.label} className="bg-[var(--bg-elev-1)] p-4">
                        <dt className="text-micro text-[var(--fg-subtle)]">{row.label}</dt>
                        <dd className="num mt-1 text-sm font-medium">{row.value}</dd>
                      </div>
                    ))}
                </dl>
              </Reveal>
            )}

            {/*
              کادر هشدار — عمداً دیده می‌شود.
              تا وقتی متن حقوقی واقعی و اطلاعات ثبتی شرکت تأمین نشده، انتشار
              این صفحه به‌عنوان سند حقوقی کامل درست نیست. این کادر جلوی
              انتشار ناخواسته را می‌گیرد. فقط با روشن کردن «بازبینی حقوقی شده» در
              تنظیمات کنار می‌رود — پر بودن فیلدها به‌تنهایی کافی نیست.
            */}
            {!legal.reviewed && (
            <Reveal>
              <div
                role="note"
                className="mb-10 rounded-lg border border-[color-mix(in_oklab,var(--warn)_40%,transparent)] bg-[var(--warn-chip)] p-5"
              >
                <p className="text-meta font-semibold text-[var(--warn-text)]">
                  این متن هنوز بازبینی حقوقی نشده
                </p>
                <p className="mt-2 text-meta leading-8 text-[var(--fg-secondary)]">
                  چیزی که در ادامه می‌خونید توضیح سادهٔ روال فعلی کار ماست، نه یه سند حقوقی کامل. اطلاعات ثبتی شرکت، مرجع رسیدگی به اختلاف و شرایط دقیق انصراف از خرید هنوز به این صفحه اضافه نشده. برای هر سؤال حقوقی یا قراردادی، لطفاً مستقیم باهامون تماس بگیرید.
                </p>
              </div>
            </Reveal>
            )}

            <div className="stack-divider">
              {clauses.map((clause, index) => (
                <Reveal key={clause.title} delay={index * 40}>
                  <section className="py-7 first:pt-0">
                    <h2 className="font-display text-lg font-bold">{clause.title}</h2>
                    <div className="mt-3 space-y-3">
                      {clause.body.map((paragraph) => (
                        <p key={paragraph} className="text-sm leading-9 text-[var(--fg-muted)]">
                          {paragraph}
                        </p>
                      ))}
                    </div>
                  </section>
                </Reveal>
              ))}
            </div>

            {/* راه‌های تماس — از تنظیمات مدیر می‌آید، نه hard-code */}
            <Reveal delay={120}>
              <div className="mt-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] p-6 sm:p-8">
                <h2 className="font-display text-lg font-bold">سؤالی دربارهٔ این شرایط دارید؟</h2>
                <p className="mt-3 text-meta leading-8 text-[var(--fg-muted)]">
                  اگه چیزی از این صفحه براتون روشن نیست یا می‌خواید دربارهٔ شرایط یه سفارش مشخص حرف بزنید، توی ساعت کاری در دسترسیم.
                </p>
                <div className="mt-6 flex flex-col gap-3 xs:flex-row xs:flex-wrap xs:items-center">
                  <Link
                    href="/contact"
                    className="inline-flex h-12 items-center justify-center rounded-md bg-[var(--brand)] px-7 text-sm font-medium text-[var(--fg-on-brand)] transition-[background-color,border-color,color,box-shadow] duration-300 hover:bg-[var(--brand-hover)] hover:shadow-[var(--shadow-brand)]"
                  >
                    تماس با ما
                  </Link>
                  <a
                    href={`tel:${settings.contact.phonesRaw[0]}`}
                    className="inline-flex h-12 items-center justify-center rounded-md border border-[var(--border-default)] px-6 text-sm font-medium transition-[background-color,border-color,color,box-shadow] duration-300 hover:border-[var(--border-brand)] hover:text-[var(--brand-text)]"
                  >
                    <span className="num">{settings.contact.phones[0]}</span>
                  </a>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </Section>
    </>
  );
}
