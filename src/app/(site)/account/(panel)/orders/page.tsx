import { OrderRow } from "@/components/account/order-row";
import { listCustomerOrders } from "@/modules/account/queries";
import { requireCustomerPage } from "@/modules/account/session";
import { ORDER_CLOSED_STATUSES } from "@/lib/constants";

import { EmptyOrders } from "@/components/account/empty-orders";

export default async function AccountOrdersPage() {
  const customer = await requireCustomerPage("/account/orders");
  const orders = await listCustomerOrders(customer.id);
  const open = orders.filter((o) => !ORDER_CLOSED_STATUSES.includes(o.status));
  const closed = orders.filter((o) => ORDER_CLOSED_STATUSES.includes(o.status));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold">سفارش‌ها و استعلام‌ها</h1>
        <p className="mt-1.5 text-meta text-[var(--fg-muted)]">روی هر کدوم بزنید تا قطعه‌ها، قیمت و وضعیتش رو ببینید.</p>
      </header>
      {orders.length === 0 ? (
        <div className="glass rounded-2xl border border-[var(--border-subtle)] p-6">
          <EmptyOrders />
        </div>
      ) : (
        <>
          {open.length > 0 && <Group title="در جریان" orders={open} />}
          {closed.length > 0 && <Group title="تموم‌شده" orders={closed} />}
        </>
      )}
    </div>
  );
}

function Group({ title, orders }: { title: string; orders: Awaited<ReturnType<typeof listCustomerOrders>> }) {
  return (
    <section>
      <h2 className="mb-3 text-meta font-semibold text-[var(--fg-muted)]">{title}</h2>
      <div className="grid gap-2.5 xl:grid-cols-2">
        {orders.map((order) => (
          <OrderRow key={order.id} order={order} />
        ))}
      </div>
    </section>
  );
}
