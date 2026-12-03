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
  title: "حریم خصوصی",
  description: "چه اطلاعاتی از شما ثبت می‌شه، برای چی، تا کی نگه داشته می‌شه و چطور می‌تونید پاکش کنید.",
  path: "/privacy",
});

/**
 * صفحهٔ «حریم خصوصی».
 *
 * ⚠️ هر جملهٔ این صفحه باید با رفتار واقعی کد بخواند. اگر جمع‌آوری داده‌ای
 * اضافه یا حذف شد (ابزار آمار، کوکی تازه، سرویس بیرونی)، همین‌جا هم به‌روز شود.
 * منابع: جدول‌های orders، customers، contact_messages، subscribers،
 * page_views، search_queries در src/db/schema.ts و src/lib/notify.ts.
 */

type Block = { id: string; title: string; points: string[] };

function blocks(paymentEnabled: boolean): Block[] {
  return [
    {
      id: "collect",
      title: "چه چیزهایی ثبت می‌شه",
      points: [
        "وقتی استعلام یا سفارش ثبت می‌کنید: اسم، شمارهٔ تماس، و اگه خودتون وارد کنید ایمیل، نام شرکت، شهر و توضیحات. به‌علاوهٔ اقلامی که خواستید.",
        "وقتی فرم تماس رو پر می‌کنید: اسم، شمارهٔ تماس، ایمیل (اختیاری) و متن پیام.",
        "وقتی عضو خبرنامه می‌شید: فقط ایمیلتون.",
        "همراه هر درخواست، نشانی IP و نوع مرورگر هم ثبت می‌شه تا جلوی درخواست‌های اسپم و تکراری رو بگیریم.",
      ],
    },
    {
      id: "stats",
      title: "آمار بازدید — بدون شناسایی شما",
      points: [
        "برای اینکه بفهمیم کدوم صفحه‌ها و کالاها بیشتر دیده می‌شن، هر بازدید با مسیر صفحه و دامنهٔ سایتی که ازش اومدید شمرده می‌شه.",
        "برای شمارش بازدیدکنندهٔ یکتا یه کد درهم‌شدهٔ روزانه ساخته می‌شه که هر روز عوض می‌شه و نمی‌شه از روش به شما رسید. IP شما در آمار بازدید ذخیره نمی‌شه.",
        "عبارت‌هایی که توی سایت جست‌وجو می‌کنید (بدون هویت شما) ثبت می‌شن تا کالاهایی رو که دنبالشون بودید و نداشتیم پیدا کنیم.",
        "از ابزارهای تبلیغاتی یا ردیاب شخص ثالث (مثل پیکسل‌های تبلیغاتی) استفاده نمی‌کنیم.",
      ],
    },
    {
      id: "cookies",
      title: "کوکی و حافظهٔ مرورگر",
      points: [
        "سایت عمومی برای بازدیدکننده کوکی نمی‌سازه.",
        "تم روشن/تیره و سبد استعلام توی حافظهٔ خود مرورگرتون (localStorage) نگه داشته می‌شه و به سرور ما فرستاده نمی‌شه، مگه وقتی خودتون درخواست رو ثبت کنید.",
      ],
    },
    {
      id: "use",
      title: "از این اطلاعات چه استفاده‌ای می‌کنیم",
      points: [
        "فقط برای جواب دادن به همون درخواست: تماس کارشناس، صدور پیش‌فاکتور، ارسال کالا و پیگیری سفارش.",
        "وقتی درخواست تازه ثبت می‌شه، اسم و شمارهٔ شما با پیامک به تیم فروش خودمون خبر داده می‌شه (از طریق سرویس پیامک sms.ir). این پیامک برای شما فرستاده نمی‌شه.",
        "اطلاعاتتون رو نمی‌فروشیم و برای تبلیغ به کسی نمی‌دیم. فقط به اندازه‌ای که برای انجام سفارش لازمه با دیگران به اشتراک گذاشته می‌شه؛ مثلاً نشانی و شماره برای شرکت حمل.",
      ],
    },
    {
      id: "payment",
      title: "پرداخت",
      points: paymentEnabled
        ? [
            "پرداخت آنلاین پیش‌فاکتور در صفحهٔ امن درگاه زرین‌پال انجام می‌شه. شمارهٔ کارت، رمز و CVV2 رو خود درگاه می‌گیره و هیچ‌وقت به سرور ما نمی‌رسه.",
            "از هر پرداخت فقط مبلغ، کد پیگیری بانک و شمارهٔ کارتِ ستاره‌دار (مثل ۶۰۳۷****۱۲۳۴) که درگاه برمی‌گردونه نگه داشته می‌شه.",
          ]
        : [
            "فعلاً پرداخت آنلاین روی سایت نداریم و هیچ اطلاعات بانکی‌ای از طریق سایت گرفته نمی‌شه. روش پرداخت هر سفارش رو کارشناس فروش هماهنگ می‌کنه.",
          ],
    },
    {
      id: "rights",
      title: "حق شما: دیدن، اصلاح و پاک کردن",
      points: [
        "وضعیت و اقلام هر پرونده رو می‌تونید با شمارهٔ پرونده و شمارهٔ تماستون در صفحهٔ «پیگیری سفارش» ببینید.",
        "هر وقت خواستید، با یه تماس یا پیام می‌تونید بخواید اطلاعات تماستون اصلاح یا پاک بشه، یا اشتراک خبرنامه لغو بشه. سوابق سفارش‌هایی که فاکتور شدن، تا جایی که قانون مالیات لازم بدونه نگه داشته می‌شن.",
      ],
    },
    {
      id: "security",
      title: "امنیت",
      points: [
        "ارتباط با سایت رمزگذاری‌شده (HTTPS) است. به پنل مدیریت فقط کارمندان مجاز با رمز شخصی دسترسی دارن و هر تغییری در پنل ثبت می‌شه.",
      ],
    },
  ];
}

export default async function PrivacyPage() {
  const [settings, paymentEnabled] = await Promise.all([getSiteSettings(), onlinePaymentEnabled()]);
  const list = blocks(paymentEnabled);

  return (
    <>
      <PageHeader
        title="حریم خصوصی"
        description="به زبون ساده: چه چیزی از شما ثبت می‌شه، برای چی، و چطور می‌تونید پاکش کنید."
        crumbs={[{ name: "حریم خصوصی", href: "/privacy" }]}
      />

      <Section>
        <div className="shell grid gap-10 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-16">
          {/* فهرست — دسکتاپ */}
          <nav aria-label="فهرست بخش‌ها" className="hidden lg:block">
            <ol className="sticky top-28 space-y-1 border-s border-[var(--border-hairline)]">
              {list.map((block, index) => (
                <li key={block.id}>
                  <a
                    href={`#${block.id}`}
                    className="-ms-px flex gap-3 border-s border-transparent py-1.5 ps-4 text-meta text-[var(--fg-muted)] transition-colors hover:border-[var(--brand)] hover:text-[var(--fg-primary)]"
                  >
                    <span className="num font-mono text-[var(--fg-subtle)]">{toFaDigits(String(index + 1).padStart(2, "0"))}</span>
                    {block.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="max-w-3xl">
            <div className="stack-divider">
              {list.map((block, index) => (
                <Reveal key={block.id} delay={index * 40}>
                  <section id={block.id} className="scroll-mt-28 py-7 first:pt-0">
                    <h2 className="font-display text-lg font-bold">{block.title}</h2>
                    <ul className="mt-4 space-y-3">
                      {block.points.map((point) => (
                        <li key={point} className="flex gap-3 text-sm leading-8 text-[var(--fg-muted)]">
                          <span className="mt-3 size-1.5 shrink-0 rounded-full bg-[var(--brand)]" aria-hidden />
                          {point}
                        </li>
                      ))}
                    </ul>
                  </section>
                </Reveal>
              ))}
            </div>

            <Reveal delay={120}>
              <div className="mt-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] p-6 sm:p-8">
                <h2 className="font-display text-lg font-bold">درخواست پاک کردن یا اصلاح اطلاعات</h2>
                <p className="mt-3 text-meta leading-8 text-[var(--fg-muted)]">
                  توی ساعت کاری ({settings.contact.workingHours}) تماس بگیرید یا از فرم تماس پیام بدید.
                  {settings.legal.companyName && <> مسئول نگهداری این اطلاعات: {settings.legal.companyName}.</>}
                </p>
                <div className="mt-6 flex flex-col gap-3 xs:flex-row xs:flex-wrap xs:items-center">
                  <Link
                    href="/contact"
                    className="inline-flex h-12 items-center justify-center rounded-md bg-[var(--brand)] px-7 text-sm font-medium text-[var(--fg-on-brand)] transition-[background-color,border-color,color,box-shadow] duration-300 hover:bg-[var(--brand-hover)] hover:shadow-[var(--shadow-brand)]"
                  >
                    فرم تماس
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
