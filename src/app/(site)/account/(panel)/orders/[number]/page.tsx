import Link from "next/link";
import { notFound } from "next/navigation";

import { Thumb } from "@/components/account/thumb";
import { Badge } from "@/components/ui/badge";
import { cn, formatDate, formatDateTime, formatPrice, toFaDigits } from "@/lib/utils";
import { getCustomerOrder } from "@/modules/account/queries";
import { requireCustomerPage } from "@/modules/account/session";
import { CUSTOMER_STATUS, PROGRESS_STEPS, progressStep } from "@/modules/account/status-copy";
import { getSiteSettings } from "@/modules/settings/queries";

export default async function AccountOrderPage({ params }: { params: Promise<{ number: string }> }) {
  const { number: raw } = await params;
  const number = decodeURIComponent(raw);
  const customer = await requireCustomerPage(`/account/orders/${encodeURIComponent(number)}`);
  const [order, settings] = await Promise.all([getCustomerOrder(customer, number), getSiteSettings()]);
  if (!order) notFound();

  const status = CUSTOMER_STATUS[order.status];
  const step = progressStep(order.status);
  const price = (item: (typeof order.items)[number]) => item.quotedUnitPrice ?? item.unitPrice;
  const anyPrice = order.items.some((item) => price(item) !== null);

  return (
    <div className="space-y-5">
      <Link href="/account/orders" className="inline-flex items-center gap-1.5 text-meta text-[var(--fg-muted)] hover:text-[var(--brand)]">
        <span aria-hidden>→</span> همهٔ سفارش‌ها
      </Link>

      {/* کارت وضعیت — ساختار از 21st.dev «Delivery progress» (ibrandify) */}
      <section className="glass rounded-2xl border border-[var(--border-subtle)] p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-micro font-medium tracking-wide text-[var(--fg-subtle)]">
              سفارش ·{" "}
              <span dir="ltr" className="font-mono">{order.number}</span>
            </p>
            <h1 className="mt-2 font-display text-2xl font-bold">{status.label}</h1>
            <p className="mt-1.5 max-w-xl text-meta leading-7 text-[var(--fg-secondary)]">{status.hint}</p>
          </div>
          <Badge tone={status.tone}>{status.label}</Badge>
        </div>

        {step !== null && (
          <>
            <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-[var(--bg-elev-3)]">
              <div
                className="h-full rounded-full bg-[var(--brand)] transition-[width] duration-700"
                style={{ width: `${((step + 1) / PROGRESS_STEPS.length) * 100}%` }}
              />
            </div>
            <ol className="mt-4 grid grid-cols-4 gap-y-3 sm:grid-cols-7">
              {PROGRESS_STEPS.map((label, i) => (
                <li key={label} className="flex items-center gap-2 text-micro max-sm:flex-col max-sm:gap-1.5 max-sm:text-center">
                  <span
                    className={cn(
                      "grid size-5 shrink-0 place-items-center rounded-full border",
                      i < step && "border-[var(--brand)] bg-[var(--brand)] text-[var(--fg-on-brand)]",
                      i === step && "border-[var(--brand)] text-[var(--brand)] shadow-[0_0_0_3px_var(--brand-soft)]",
                      i > step && "border-[var(--border-subtle)] text-transparent",
                    )}
                    aria-hidden
                  >
                    {i < step ? (
                      <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="m2.5 6.5 2.2 2 4.8-5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    ) : (
                      <span className="size-1.5 rounded-full bg-current" />
                    )}
                  </span>
                  <span className={i <= step ? "font-medium text-[var(--fg-primary)]" : "text-[var(--fg-subtle)]"}>{label}</span>
                </li>
              ))}
            </ol>
          </>
        )}

        <dl className="mt-6 grid gap-x-6 gap-y-3 border-t border-[var(--border-hairline)] pt-5 text-meta sm:grid-cols-3">
          <Info label="ثبت" value={formatDateTime(order.createdAt)} />
          {order.quotedAt && <Info label="اعلام قیمت" value={formatDate(order.quotedAt)} />}
          {order.quoteValidUntil && <Info label="قیمت معتبر تا" value={formatDate(order.quoteValidUntil)} />}
          {order.confirmedAt && <Info label="تأیید" value={formatDate(order.confirmedAt)} />}
          {order.completedAt && <Info label="تحویل" value={formatDate(order.completedAt)} />}
          <Info label="آخرین تغییر" value={formatDateTime(order.updatedAt)} />
        </dl>
      </section>

      <div className="grid gap-5 lg:grid-cols-[1fr_18rem]">
        <section className="glass rounded-2xl border border-[var(--border-subtle)] p-5 sm:p-6">
          <h2 className="mb-4 font-display text-base font-bold">
            قطعه‌ها <span className="num text-meta font-normal text-[var(--fg-muted)]">({toFaDigits(order.items.length)})</span>
          </h2>
          <ul className="divide-y divide-[var(--border-hairline)]">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-center gap-4 py-3">
                <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elev-2)]">
                  <Thumb src={item.imageUrl} />
                </span>
                <span className="min-w-0 flex-1">
                  {item.productSlug ? (
                    <Link href={`/products/${item.productSlug}`} className="line-clamp-2 text-sm font-medium hover:text-[var(--brand)]">
                      {item.productName}
                    </Link>
                  ) : (
                    <span className="line-clamp-2 text-sm font-medium">{item.productName}</span>
                  )}
                  <span className="num mt-0.5 block text-micro text-[var(--fg-muted)]">
                    {toFaDigits(item.quantity)} {item.unit}
                    {price(item) !== null && ` × ${formatPrice(price(item))}`}
                  </span>
                </span>
                <span className="num shrink-0 text-meta font-semibold">
                  {price(item) !== null ? formatPrice(price(item)! * item.quantity) : "در انتظار قیمت"}
                </span>
              </li>
            ))}
          </ul>
          {order.note && (
            <div className="mt-4 rounded-lg bg-[var(--bg-elev-2)] px-4 py-3 text-meta leading-7 text-[var(--fg-secondary)]">
              <span className="font-medium text-[var(--fg-primary)]">توضیح شما: </span>
              {order.note}
            </div>
          )}
        </section>

        <aside className="space-y-5">
          {anyPrice && order.total > 0 && (
            <section className="glass rounded-2xl border border-[var(--border-subtle)] p-5">
              <dl className="space-y-2.5 text-meta">
                <Row label="جمع قطعه‌ها" value={formatPrice(order.subtotal)} />
                {order.discount > 0 && <Row label="تخفیف" value={`− ${formatPrice(order.discount)}`} />}
                {order.shipping > 0 && <Row label="ارسال" value={formatPrice(order.shipping)} />}
                {order.tax > 0 && <Row label="مالیات" value={formatPrice(order.tax)} />}
                <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-3 text-sm font-bold">
                  <dt>مبلغ نهایی</dt>
                  <dd className="num text-[var(--brand)]">{formatPrice(order.total)}</dd>
                </div>
              </dl>
            </section>
          )}
          <section className="glass rounded-2xl border border-[var(--border-subtle)] p-5 text-meta leading-7">
            <p className="font-medium">سؤالی دربارهٔ این سفارش دارید؟</p>
            <p className="text-[var(--fg-muted)]">
              شمارهٔ <span dir="ltr" className="font-mono">{order.number}</span> رو موقع تماس بگید تا سریع‌تر پیداش کنیم.
            </p>
            <a
              href={`tel:${settings.contact.mobileRaw}`}
              className="press mt-3 flex h-11 items-center justify-center rounded-md bg-[var(--brand)] text-sm font-medium text-[var(--fg-on-brand)] hover:bg-[var(--brand-hover)]"
            >
              تماس با کارشناس
            </a>
            <Link
              href={`/account/tickets/new?order=${encodeURIComponent(order.number)}`}
              className="press mt-2 flex h-11 items-center justify-center rounded-md border border-[var(--border-default)] text-sm font-medium text-[var(--fg-primary)] hover:border-[var(--border-brand)] hover:text-[var(--brand)]"
            >
              تیکت بدید
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[var(--fg-subtle)]">{label}</dt>
      <dd className="num mt-0.5 font-medium text-[var(--fg-primary)]">{value}</dd>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-[var(--fg-muted)]">{label}</dt>
      <dd className="num font-medium">{value}</dd>
    </div>
  );
}
