import Link from "next/link";

import { OrderRow } from "@/components/account/order-row";
import { EmptyOrders } from "@/components/account/empty-orders";
import { toFaDigits } from "@/lib/utils";
import { countOpenOrders, listAddresses, listCustomerOrders } from "@/modules/account/queries";
import { requireCustomerPage } from "@/modules/account/session";

export default async function AccountHome() {
  const customer = await requireCustomerPage();
  const [orders, counts, addresses] = await Promise.all([
    listCustomerOrders(customer.id, 4),
    countOpenOrders(customer.id),
    listAddresses(customer.id),
  ]);
  const firstName = customer.fullName.split(" ")[0];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold">{firstName ? `سلام ${firstName}` : "سلام"}</h1>
        <p className="mt-1.5 text-meta leading-7 text-[var(--fg-muted)]">
          هر استعلام یا سفارشی که با شمارهٔ {toFaDigits(customer.phone)} ثبت شده این‌جاست، با آخرین وضعیتش.
        </p>
      </header>

      {!customer.fullName && (
        <Link
          href="/account/profile"
          className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border-brand)] bg-[var(--brand-soft)] px-5 py-4 text-sm font-medium text-[var(--brand-text)]"
        >
          اسمتون رو هنوز ننوشتید؛ با اسم، کارشناس راحت‌تر پیداتون می‌کنه.
          <span aria-hidden>←</span>
        </Link>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="پرونده‌های باز" value={counts.open} href="/account/orders" />
        <Stat label="همهٔ پرونده‌ها" value={counts.all} href="/account/orders" />
        <Stat label="آدرس‌های ذخیره‌شده" value={addresses.length} href="/account/addresses" />
        <Link
          href="/products"
          className="flex flex-col justify-between rounded-xl border border-[var(--border-brand)] bg-[var(--brand)] p-4 text-[var(--fg-on-brand)] transition-shadow hover:shadow-[var(--shadow-brand)]"
        >
          <span className="text-meta font-medium opacity-90">قطعه لازم دارید؟</span>
          <span className="mt-3 font-display text-base font-bold">استعلام تازه ←</span>
        </Link>
      </div>

      <section className="glass rounded-2xl border border-[var(--border-subtle)] p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-base font-bold">آخرین پرونده‌ها</h2>
          {counts.all > orders.length && (
            <Link href="/account/orders" className="text-meta font-medium text-[var(--brand)] hover:underline">
              همه
            </Link>
          )}
        </div>
        {orders.length === 0 ? (
          <EmptyOrders />
        ) : (
          <div className="space-y-2.5">
            {orders.map((order) => (
              <OrderRow key={order.id} order={order} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, href }: { label: string; value: number; href: string }) {
  return (
    <Link
      href={href}
      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] p-4 transition-colors hover:border-[var(--border-brand)]"
    >
      <span className="block text-meta text-[var(--fg-muted)]">{label}</span>
      <span className="num mt-2 block font-display text-2xl font-bold">{toFaDigits(value)}</span>
    </Link>
  );
}
