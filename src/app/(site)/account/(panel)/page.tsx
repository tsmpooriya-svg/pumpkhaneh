import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { requireCustomer } from "@/lib/customer-auth";
import { pageMetadata } from "@/lib/seo";
import { formatDate, formatPrice, toFaDigits } from "@/lib/utils";
import { listCustomerOrders } from "@/modules/account/queries";

export const metadata: Metadata = pageMetadata({ title: "سفارش‌های من", path: "/account", noIndex: true });

export default async function AccountOrdersPage() {
  const customer = await requireCustomer("/account");
  const orders = await listCustomerOrders(customer.phone);
  const named = customer.fullName !== customer.phone;

  return (
    <div className="space-y-6">
      {!named && (
        <Link
          href="/account/profile"
          className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border-brand)] bg-[var(--brand-soft)] p-4 text-meta transition-colors hover:bg-[var(--brand-chip)]"
        >
          <span>
            <span className="font-semibold text-[var(--brand-text)]">اطلاعاتتون رو کامل کنید.</span>{" "}
            <span className="text-[var(--fg-secondary)]">با نام و نشانی، سفارش بعدی یه قدم کوتاه‌تر می‌شه.</span>
          </span>
          <span aria-hidden className="text-[var(--brand-text)]">←</span>
        </Link>
      )}

      <div className="flex items-baseline justify-between">
        <h2 className="font-display text-xl font-bold">سفارش‌های من</h2>
        {orders.length > 0 && (
          <span className="text-meta text-[var(--fg-subtle)]">
            <span className="num">{toFaDigits(orders.length)}</span> پرونده
          </span>
        )}
      </div>

      {orders.length === 0 ? (
        <div className="blueprint rounded-xl border border-dashed border-[var(--border-default)] bg-[var(--bg-elev-1)] p-10 text-center">
          <p className="font-display text-lg font-bold">هنوز سفارشی ثبت نکردید</p>
          <p className="mx-auto mt-2 max-w-sm text-meta leading-7 text-[var(--fg-muted)]">
            از کاتالوگ قطعه‌تون رو پیدا کنید و استعلام بگیرید؛ هر درخواستی که با همین شماره ثبت کنید این‌جا میاد.
          </p>
          <Link
            href="/products"
            className="mt-6 inline-flex h-11 items-center rounded-md bg-[var(--brand)] px-6 text-sm font-medium text-[var(--fg-on-brand)] transition-[background-color,box-shadow] hover:bg-[var(--brand-hover)] hover:shadow-[var(--shadow-brand)]"
          >
            رفتن به کاتالوگ
          </Link>
        </div>
      ) : (
        <ul className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elev-1)]">
          {orders.map((order) => (
            <li key={order.number} className="border-b border-[var(--border-hairline)] last:border-b-0">
              <Link
                href={`/account/orders/${encodeURIComponent(order.number)}`}
                className="group grid gap-3 p-4 transition-colors hover:bg-[var(--bg-elev-2)] sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-5"
              >
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2">
                    <bdi dir="ltr" className="font-mono text-sm font-bold tracking-wider">
                      {order.number}
                    </bdi>
                    <Badge tone={order.statusTone} size="sm" dot>
                      {order.statusLabel}
                    </Badge>
                    {order.paymentLabel && (
                      <Badge tone={order.paymentTone} size="sm">
                        {order.paymentLabel}
                      </Badge>
                    )}
                  </span>
                  <span className="mt-1.5 block truncate text-meta text-[var(--fg-muted)]">
                    {order.typeLabel} · {formatDate(order.createdAt)} ·{" "}
                    {order.firstItem ?? "—"}
                    {order.itemCount > 1 && <> و {toFaDigits(order.itemCount - 1)} قلم دیگه</>}
                  </span>
                </span>
                <span className="flex items-center justify-between gap-4 sm:justify-end">
                  <span className="num text-sm font-semibold">
                    {order.total > 0 ? formatPrice(order.total) : <span className="text-[var(--fg-subtle)]">در انتظار قیمت</span>}
                  </span>
                  <span aria-hidden className="text-[var(--fg-subtle)] transition-transform group-hover:-translate-x-1">
                    ←
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
