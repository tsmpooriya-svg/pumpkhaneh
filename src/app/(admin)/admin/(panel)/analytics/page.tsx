import Link from "next/link";

import { AdminPageHeader, DataTable, Panel, StatCard, Td, Tr } from "@/components/admin/ui";
import { TrafficChart } from "@/components/admin/traffic-chart";
import { requirePageAccess } from "@/lib/auth";
import { formatPrice, toFaDigits } from "@/lib/utils";
import { getFunnelInsights, getSalesReport, getTrafficInsights } from "@/modules/admin/queries";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
export const dynamic = "force-dynamic";

/** بازه‌های قابل انتخاب — عدد دلخواه از کوئری پذیرفته نمی‌شود */
const RANGES = [7, 30, 90] as const;

const KIND_LABEL: Record<string, string> = {
  home: "صفحهٔ اصلی",
  product: "صفحهٔ محصول",
  catalog: "فهرست محصولات",
  brand: "برند",
  news: "خبر",
  solution: "راهکار",
  quote: "فرم استعلام",
  contact: "تماس",
  page: "سایر صفحه‌ها",
};

/**
 * نام خواندنی یک مسیر.
 *
 * مسیر خام در ستون اصلی بد می‌نشیند: در متن راست‌به‌چپ، «/products/x» به شکل
 * «products/x/» دیده می‌شود، و «/» تنهای صفحهٔ اصلی اصلاً چیزی نمی‌گوید.
 */
const CHANNEL_LABEL: Record<string, string> = {
  tel: "تماس تلفنی",
  whatsapp: "واتس‌اپ",
  telegram: "تلگرام",
  email: "ایمیل",
  sms: "پیامک",
};

/** درصد نسبت به بازدیدکننده‌ها، با یک رقم اعشار برای عددهای کوچک */
function percentOf(part: number, whole: number): string {
  if (whole <= 0) return "—";
  if (part <= 0) return "۰٪";
  const value = (part / whole) * 100;
  return `${toFaDigits(value < 10 ? value.toFixed(1) : Math.round(value))}٪`;
}

/** مقایسه با بازهٔ هم‌اندازهٔ قبلی، مثل «۱۲ در ۳۰ روز قبل» */
function versusPrevious(previous: number, days: number, format: (n: number) => string = toFaDigits): string {
  return `${format(previous)} در ${toFaDigits(days)} روز قبل`;
}

/** ساعت به متن کوتاه: زیر یک روز به ساعت، بیشتر به روز */
function formatHours(hours: number | null): string {
  if (hours === null) return "—";
  if (hours < 1) return "کمتر از ۱ ساعت";
  if (hours < 48) return `${toFaDigits(Math.round(hours))} ساعت`;
  return `${toFaDigits(Math.round(hours / 24))} روز`;
}

function pageLabel(row: { path: string; kind: string; title: string | null }): string {
  if (row.title) return row.title;
  if (row.path === "/") return "صفحهٔ اصلی";
  return KIND_LABEL[row.kind] ?? row.path;
}

export default async function AdminAnalyticsPage({ searchParams }: { searchParams: SearchParams }) {
  await requirePageAccess("logs");

  const params = await searchParams;
  const asked = Number(Array.isArray(params.days) ? params.days[0] : params.days);
  const days = RANGES.includes(asked as (typeof RANGES)[number]) ? asked : 30;

  const [data, funnel, sales] = await Promise.all([
    getTrafficInsights(days),
    getFunnelInsights(days),
    getSalesReport(days),
  ]);
  const { current: salesNow, previous: salesBefore } = sales;

  /*
    پله‌های قیف. ثبت استعلام و پیام تماس شمار پرونده‌اند، نه بازدیدکننده؛ ولی
    کنار هم همین را نشان می‌دهند که مدیر لازم دارد: مشتری کجا رها می‌کند.
  */
  const funnelSteps = [
    { label: "بازدیدکننده", value: funnel.steps.visitors, hint: "یکتای روزانه" },
    { label: "دیدن صفحهٔ محصول", value: funnel.steps.productViewers, hint: "بازدیدکننده" },
    { label: "افزودن به سبد استعلام", value: funnel.steps.cartAdders, hint: "بازدیدکننده" },
    { label: "باز کردن فرم استعلام", value: funnel.steps.quoteViewers, hint: "بازدیدکننده" },
    { label: "ثبت استعلام/سفارش", value: funnel.steps.quotes, hint: "پرونده" },
    { label: "زدن روی تلفن، واتس‌اپ یا ایمیل", value: funnel.steps.contactClickers, hint: "بازدیدکننده" },
    { label: "پیام از فرم تماس", value: funnel.steps.messages, hint: "پیام" },
  ];

  /*
    نسبت بازدید به بازدیدکننده — «هر نفر چند صفحه دید». عدد خودش کوچک است ولی
    چیزی می‌گوید که دو عدد دیگر نمی‌گویند: کسی که آمده گشته یا همان صفحهٔ اول
    را بسته.
  */
  const perVisitor = data.visitors > 0 ? (data.views / data.visitors).toFixed(1) : "۰";

  return (
    <>
      <AdminPageHeader
        title="آمار بازدید"
        description="از داده‌های خود سایت، بدون سرویس بیرونی و بدون کوکی. هیچ IP ذخیره نمی‌شود."
      />

      <div className="mb-6 flex gap-2">
        {RANGES.map((range) => (
          <Link
            key={range}
            href={`/admin/analytics?days=${range}`}
            className={
              range === days
                ? "rounded-lg bg-[var(--brand)] px-3 py-1.5 text-xs font-medium text-[var(--fg-on-brand)]"
                : "rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs text-[var(--fg-secondary)] hover:bg-[var(--bg-elev-2)]"
            }
          >
            {toFaDigits(range)} روز
          </Link>
        ))}
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="بازدید صفحه" value={toFaDigits(data.views)} />
        <StatCard
          label="بازدیدکننده"
          value={toFaDigits(data.visitors)}
          hint="مجموع یکتاهای روزانه"
          tone="info"
        />
        <StatCard label="صفحه به ازای هر نفر" value={toFaDigits(perVisitor)} tone="ok" />
        <StatCard
          label="ورود مستقیم"
          value={toFaDigits(Math.max(0, data.direct))}
          hint="بدون ارجاع از سایت دیگر"
          tone="warn"
        />
      </div>

      {/*
        گزارش فروش: از پرونده‌های ثبت‌شده در همین بازه. «خرید شده» یعنی وضعیت
        تأییدشده یا بعد از آن؛ پرونده‌های «رد شده» (اسپم) شمرده نمی‌شوند.
      */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="پروندهٔ استعلام/سفارش"
          value={toFaDigits(salesNow.cases)}
          hint={versusPrevious(salesBefore.cases, days)}
          href={`/admin/orders?days=${days}`}
        />
        <StatCard
          label="قیمت اعلام‌شده"
          value={`${toFaDigits(salesNow.quoted)} (${percentOf(salesNow.quoted, salesNow.cases)})`}
          hint={`میانهٔ زمان پاسخ: ${formatHours(salesNow.medianQuoteHours)}`}
          tone="info"
        />
        <StatCard
          label="خرید نهایی‌شده"
          value={`${toFaDigits(salesNow.won)} (${percentOf(salesNow.won, salesNow.cases)})`}
          hint={`${versusPrevious(salesBefore.won, days)} · ${toFaDigits(salesNow.cancelled)} لغو`}
          tone="ok"
        />
        <StatCard
          label="جمع مبلغ خریدها"
          value={formatPrice(salesNow.wonAmount)}
          hint={versusPrevious(salesBefore.wonAmount, days, (n) => formatPrice(n))}
          tone="warn"
        />
      </div>

      {/* تمام‌عرض: جدول‌های پنل کمینهٔ ۴۴rem دارند و در نیم‌عرض ستون‌ها از دید می‌رفتند */}
      <div className="mb-6 grid gap-4">
        <Panel title="پرتقاضاترین برندها" padded={false}>
          <DataTable head={["برند", "پرونده", "خرید شده"]} empty={sales.byBrand.length === 0}>
            {sales.byBrand.map((row) => (
              <Tr key={row.brand ?? "-"}>
                <Td>
                  <span className="block text-[var(--fg-primary)]">{row.brand ?? "بی‌برند یا محصول حذف‌شده"}</span>
                  <span className="block text-micro text-[var(--fg-subtle)]">{toFaDigits(row.quantity)} عدد درخواستی</span>
                </Td>
                <Td>{toFaDigits(row.cases)}</Td>
                <Td>{toFaDigits(row.won)}</Td>
              </Tr>
            ))}
          </DataTable>
        </Panel>

        <Panel title="پرتقاضاترین محصول‌ها" padded={false}>
          <DataTable head={["محصول", "پرونده", "خرید شده"]} empty={sales.byProduct.length === 0}>
            {sales.byProduct.map((row) => (
              <Tr key={`${row.name}|${row.slug ?? ""}`}>
                <Td>
                  <span className="block text-[var(--fg-primary)]">{row.name}</span>
                  <span className="block text-micro text-[var(--fg-subtle)]">{toFaDigits(row.quantity)} عدد درخواستی</span>
                </Td>
                <Td>{toFaDigits(row.cases)}</Td>
                <Td>{toFaDigits(row.won)}</Td>
              </Tr>
            ))}
          </DataTable>
        </Panel>
      </div>

      <Panel title={`روند ${toFaDigits(days)} روز گذشته`} className="mb-6">
        <TrafficChart data={data.daily} />
      </Panel>

      <Panel title="قیف فروش: از دیدن تا تماس" className="mb-6" padded={false}>
        <DataTable head={["پله", "شمار", "نسبت به بازدیدکننده‌ها"]}>
          {funnelSteps.map((step) => (
            <Tr key={step.label}>
              <Td>
                <span className="block text-[var(--fg-primary)]">{step.label}</span>
                <span className="block text-micro text-[var(--fg-subtle)]">{step.hint}</span>
              </Td>
              <Td>{toFaDigits(step.value)}</Td>
              <Td>{percentOf(step.value, funnel.steps.visitors)}</Td>
            </Tr>
          ))}
        </DataTable>
      </Panel>

      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        <Panel title="بیشترین افزوده‌شده به سبد استعلام" padded={false}>
          <DataTable head={["محصول", "دفعه", "بازدیدکننده"]} empty={funnel.cartProducts.length === 0}>
            {funnel.cartProducts.map((row) => (
              <Tr key={row.slug ?? "?"}>
                <Td>
                  <span className="block text-[var(--fg-primary)]">{row.name ?? row.slug}</span>
                  <span
                    className="block text-micro text-[var(--fg-subtle)]"
                    dir="ltr"
                    style={{ textAlign: "start" }}
                  >
                    {row.slug}
                  </span>
                </Td>
                <Td>{toFaDigits(row.adds)}</Td>
                <Td>{toFaDigits(row.visitors)}</Td>
              </Tr>
            ))}
          </DataTable>
        </Panel>

        <Panel title="راه تماس انتخاب‌شده" padded={false}>
          <DataTable head={["راه تماس", "کلیک", "بازدیدکننده"]} empty={funnel.channels.length === 0}>
            {funnel.channels.map((row) => (
              <Tr key={row.channel ?? "?"}>
                <Td>{CHANNEL_LABEL[row.channel ?? ""] ?? row.channel}</Td>
                <Td>{toFaDigits(row.clicks)}</Td>
                <Td>{toFaDigits(row.visitors)}</Td>
              </Tr>
            ))}
          </DataTable>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="پربازدیدترین صفحه‌ها" padded={false}>
          <DataTable head={["صفحه", "بازدید", "بازدیدکننده"]} empty={data.pages.length === 0}>
            {data.pages.map((row) => (
              <Tr key={row.path}>
                <Td>
                  {/* نام محصول اگر بود؛ یک نامک به تنهایی به مدیر فروش چیزی نمی‌گوید */}
                  <span className="block text-[var(--fg-primary)]">{pageLabel(row)}</span>
                  {/* مسیر همیشه لاتین است و باید چپ‌به‌راست خوانده شود */}
                  <span
                    className="block text-micro text-[var(--fg-subtle)]"
                    dir="ltr"
                    style={{ textAlign: "start" }}
                  >
                    {row.path}
                  </span>
                </Td>
                <Td>{toFaDigits(row.views)}</Td>
                <Td>{toFaDigits(row.visitors)}</Td>
              </Tr>
            ))}
          </DataTable>
        </Panel>

        <div className="grid gap-4">
          <Panel title="از کجا آمده‌اند" padded={false}>
            <DataTable head={["دامنه", "بازدید"]} empty={data.referrers.length === 0}>
              {data.referrers.map((row) => (
                <Tr key={row.host ?? "?"}>
                  <Td dir="ltr" style={{ textAlign: "start" }}>
                    {row.host}
                  </Td>
                  <Td>{toFaDigits(row.views)}</Td>
                </Tr>
              ))}
            </DataTable>
          </Panel>

          <Panel title="تفکیک نوع صفحه" padded={false}>
            <DataTable head={["نوع", "بازدید"]} empty={data.kinds.length === 0}>
              {data.kinds.map((row) => (
                <Tr key={row.kind}>
                  <Td>{KIND_LABEL[row.kind] ?? row.kind}</Td>
                  <Td>{toFaDigits(row.views)}</Td>
                </Tr>
              ))}
            </DataTable>
          </Panel>
        </div>
      </div>
    </>
  );
}
