import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { requirePageAccess } from "@/lib/auth";
import { formatDate, formatPrice, toFaDigits } from "@/lib/utils";
import { getOrderById } from "@/modules/admin/queries";
import { getSiteSettings } from "@/modules/settings/queries";

import { PrintButton } from "./print-button";

type Params = Promise<{ id: string }>;

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "پیش‌فاکتور" };

/**
 * =============================================================================
 *  نسخهٔ چاپی پیش‌فاکتور
 * =============================================================================
 *  کارشناس در پروندهٔ سفارش قیمت را ثبت می‌کند، ولی تا امروز چیزی نبود که به
 *  خریدار فرستاده شود. خریدار سازمانی (پیمانکار، تأسیسات ساختمان، کارخانه) بی
 *  پیش‌فاکتور مکتوب خرید را تأیید نمی‌کند. این برگه همان داده‌های پرونده را
 *  روی کاغذ سفید می‌نشاند؛ مرورگر آن را چاپ یا PDF می‌کند.
 *
 *  بیرون از پوستهٔ پنل است (گروه (print)) تا نوار کناری و پس‌زمینه در چاپ
 *  نیاید. دسترسی همان دسترسی «سفارش‌ها» است.
 *
 *  هیچ چیزی از خودش نمی‌سازد: نام، تلفن و نشانی فروشنده از تنظیمات سایت،
 *  قیمت‌ها از پرونده. قیمتی که هنوز ثبت نشده «—» می‌ماند، نه صفر.
 * =============================================================================
 */
export default async function ProformaPage({ params }: { params: Params }) {
  await requirePageAccess("orders");

  const { id } = await params;
  const [data, settings] = await Promise.all([getOrderById(id), getSiteSettings()]);
  if (!data) notFound();

  const { order, items } = data;
  const priced = items.some((item) => (item.quotedUnitPrice ?? item.unitPrice) !== null);
  const sellerPhones = [...settings.contact.phones, settings.contact.mobile].filter(Boolean);

  return (
    <div className="min-h-screen bg-neutral-100 py-8 text-neutral-900 print:min-h-0 print:bg-white print:py-0">
      <style>{"@page { size: A4; margin: 14mm; }"}</style>
      <div className="mx-auto mb-4 flex max-w-[52rem] items-center justify-between gap-3 px-4 print:hidden">
        <Link href={`/admin/orders/${order.id}`} className="text-sm text-neutral-600 underline">
          بازگشت به پرونده
        </Link>
        <PrintButton />
      </div>

      <article className="mx-auto max-w-[52rem] bg-white p-8 shadow-sm print:max-w-none print:p-0 print:shadow-none">
        {/* div و نه header: قاعدهٔ چاپ سراسری (globals.css) هر header را در چاپ پنهان می‌کند */}
        <div className="flex flex-wrap items-start justify-between gap-6 border-b border-neutral-300 pb-5">
          <div>
            <h1 className="text-2xl font-bold text-neutral-900">پیش‌فاکتور</h1>
            <p className="mt-2 text-sm text-neutral-600">
              شمارهٔ پرونده: <span dir="ltr">{order.number}</span>
            </p>
            <p className="text-sm text-neutral-600">تاریخ: {formatDate(order.quotedAt ?? order.createdAt)}</p>
            {order.quoteValidUntil && (
              <p className="text-sm text-neutral-600">اعتبار تا: {formatDate(order.quoteValidUntil)}</p>
            )}
          </div>
          <div className="text-sm leading-7">
            <p className="text-base font-semibold">{settings.name}</p>
            {sellerPhones.length > 0 && <p>تلفن: {sellerPhones.join(" · ")}</p>}
            {settings.contact.email && <p dir="ltr" className="text-end">{settings.contact.email}</p>}
            {settings.contact.address && <p className="max-w-[18rem]">{settings.contact.address}</p>}
          </div>
        </div>

        <section className="grid gap-1 border-b border-neutral-300 py-4 text-sm sm:grid-cols-2">
          <p>
            <span className="text-neutral-500">خریدار: </span>
            {order.contactName}
          </p>
          {order.contactCompany && (
            <p>
              <span className="text-neutral-500">شرکت: </span>
              {order.contactCompany}
            </p>
          )}
          <p>
            <span className="text-neutral-500">تلفن: </span>
            <span dir="ltr">{order.contactPhone}</span>
          </p>
          {order.contactCity && (
            <p>
              <span className="text-neutral-500">شهر: </span>
              {order.contactCity}
            </p>
          )}
        </section>

        <table className="mt-4 w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-neutral-400 text-neutral-600">
              <th scope="col" className="py-2 text-start font-medium">ردیف</th>
              <th scope="col" className="py-2 text-start font-medium">شرح کالا</th>
              <th scope="col" className="py-2 text-start font-medium">تعداد</th>
              <th scope="col" className="py-2 text-start font-medium">قیمت واحد</th>
              <th scope="col" className="py-2 text-start font-medium">جمع</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => {
              const unitPrice = item.quotedUnitPrice ?? item.unitPrice;
              const lineTotal = item.lineTotal ?? (unitPrice !== null ? unitPrice * item.quantity : null);
              return (
                <tr key={item.id} className="border-b border-neutral-200 align-top">
                  <td className="py-2.5">{toFaDigits(index + 1)}</td>
                  <td className="py-2.5">
                    {item.productName}
                    {item.productSku && (
                      <span className="block text-xs text-neutral-500" dir="ltr" style={{ textAlign: "start" }}>
                        {item.productSku}
                      </span>
                    )}
                    {item.note && <span className="block text-xs text-neutral-500">{item.note}</span>}
                  </td>
                  <td className="py-2.5">
                    {toFaDigits(item.quantity)} {item.unit}
                  </td>
                  <td className="py-2.5">{formatPrice(unitPrice)}</td>
                  <td className="py-2.5">{formatPrice(lineTotal)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {order.total > 0 ? (
          <dl className="ms-auto mt-4 w-full max-w-[18rem] space-y-1.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-neutral-600">جمع اقلام</dt>
              <dd>{formatPrice(order.subtotal)}</dd>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between">
                <dt className="text-neutral-600">تخفیف</dt>
                <dd>− {formatPrice(order.discount)}</dd>
              </div>
            )}
            {order.tax > 0 && (
              <div className="flex justify-between">
                <dt className="text-neutral-600">مالیات</dt>
                <dd>+ {formatPrice(order.tax)}</dd>
              </div>
            )}
            {order.shipping > 0 && (
              <div className="flex justify-between">
                <dt className="text-neutral-600">حمل</dt>
                <dd>+ {formatPrice(order.shipping)}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-neutral-400 pt-2 text-base font-bold">
              <dt>مبلغ قابل پرداخت</dt>
              <dd>{formatPrice(order.total)}</dd>
            </div>
          </dl>
        ) : (
          <p className="mt-4 rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 print:hidden">
            {priced
              ? "جمع کل پرونده هنوز ثبت نشده است."
              : "هنوز قیمتی برای این پرونده ثبت نشده است. پیش از فرستادن، در پرونده «ثبت قیمت و صدور پیش‌فاکتور» را بزنید."}
          </p>
        )}
      </article>
    </div>
  );
}
