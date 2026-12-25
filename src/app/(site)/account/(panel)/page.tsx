import Link from "next/link";

import { OrderRow } from "@/components/account/order-row";
import { EmptyOrders } from "@/components/account/empty-orders";
import { toFaDigits } from "@/lib/utils";
import { countOpenOrders, listAddresses, listCustomerOrders } from "@/modules/account/queries";
import { requireCustomerPage } from "@/modules/account/session";
import { countCustomerUnreadTickets } from "@/modules/support/queries";

export default async function AccountHome() {
  const customer = await requireCustomerPage();
  const [orders, counts, addresses, unreadTickets] = await Promise.all([
    listCustomerOrders(customer, 4),
    countOpenOrders(customer),
    listAddresses(customer.id),
    countCustomerUnreadTickets(customer.id),
  ]);
  const firstName = customer.fullName.split(" ")[0];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold">{firstName ? `سلام ${firstName}` : "سلام"}</h1>
        <p className="mt-1.5 text-meta leading-7 text-[var(--fg-muted)]">
          سفارش‌ها و آخرین وضعیتشون رو اینجا می‌بینید.
        </p>
      </header>

      {!customer.fullName && (
        <Link
          href="/account/profile"
          className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border-brand)] bg-[var(--brand-soft)] px-5 py-4 text-sm font-medium text-[var(--brand-text)]"
        >
          هنوز اسمتون رو وارد نکردید. برای پیگیری راحت‌تر سفارش‌ها، اسمتون رو بنویسید.
          <span aria-hidden>←</span>
        </Link>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="سفارش‌های در جریان" value={counts.open} href="/account/orders" />
        <Stat label="همهٔ سفارش‌ها" value={counts.all} href="/account/orders" />
        <Stat label="آدرس‌های ذخیره‌شده" value={addresses.length} href="/account/addresses" />
        <Stat label="پاسخ‌های تازه" value={unreadTickets} href="/account/tickets" />
        <Link
          href="/products"
          className="flex flex-col justify-between rounded-xl border border-[var(--border-brand)] bg-[var(--brand)] p-4 text-[var(--fg-on-brand)] transition-shadow hover:shadow-[var(--shadow-brand)]"
        >
          <span className="text-meta font-medium opacity-90">قطعه لازم دارید؟</span>
          <span className="mt-3 font-display text-base font-bold">سفارش تازه ←</span>
        </Link>
      </div>

      <section className="grid gap-3 sm:grid-cols-3" aria-label="دسترسی سریع">
        <QuickLink href="/account/tickets/new" title="سؤال تازه دارید؟" detail="یک تیکت برای پشتیبانی بسازید" icon="M10 4v12M4 10h12" />
        <QuickLink href="/account/profile" title="اطلاعات حساب" detail="نام، ایمیل و رمز ورود" icon="M10 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM4 17c.8-3 3.2-4.5 6-4.5s5.2 1.5 6 4.5" />
        <QuickLink href="/account/addresses" title="آدرس‌های ارسال" detail="آدرس آمادهٔ سفارش را انتخاب کنید" icon="M10 17s5-4.6 5-8.5a5 5 0 0 0-10 0C5 12.4 10 17 10 17Z" />
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[color-mix(in_oklab,var(--bg-elev-1)_75%,transparent)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between" aria-label="اطلاعات تماس حساب">
        <div>
          <p className="text-micro text-[var(--fg-subtle)]">حساب فعال با</p>
          <p className="mt-1 text-sm font-medium text-[var(--fg-primary)]">
            <span dir="ltr" className="num">{customer.phone}</span>{customer.email && <><span className="mx-2 text-[var(--fg-subtle)]">·</span><span>{customer.email}</span></>}
          </p>
        </div>
        <Link href="/account/profile" className="text-meta font-medium text-[var(--brand)] hover:underline">ویرایش اطلاعات حساب ←</Link>
      </section>

      <section className="glass rounded-2xl border border-[var(--border-subtle)] p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-base font-bold">آخرین سفارش‌ها</h2>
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

function QuickLink({ href, title, detail, icon }: { href: string; title: string; detail: string; icon: string }) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] p-3.5 transition-[border-color,background-color,transform] hover:-translate-y-0.5 hover:border-[var(--border-brand)] hover:bg-[var(--brand-soft)]"
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] text-[var(--brand)]">
        <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><path d={icon} strokeLinecap="round" strokeLinejoin="round" /></svg>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-[var(--fg-primary)]">{title}</span>
        <span className="mt-0.5 block truncate text-micro text-[var(--fg-subtle)]">{detail}</span>
      </span>
      <span className="text-[var(--fg-subtle)] transition-transform group-hover:-translate-x-0.5 group-hover:text-[var(--brand)]" aria-hidden>←</span>
    </Link>
  );
}
