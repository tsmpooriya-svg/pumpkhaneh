import Link from "next/link";

import { NewTicketForm } from "@/components/support/ticket-form";
import { listCustomerOrders } from "@/modules/account/queries";
import { requireCustomerPage } from "@/modules/account/session";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function NewTicketPage({ searchParams }: { searchParams: SearchParams }) {
  const customer = await requireCustomerPage("/account/tickets/new");
  const params = await searchParams;
  const orders = await listCustomerOrders(customer.id, 30);
  const wanted = typeof params.order === "string" ? params.order : undefined;
  const defaultOrder = orders.some((o) => o.number === wanted) ? wanted : undefined;

  return (
    <div className="space-y-5">
      <Link href="/account/tickets" className="inline-flex items-center gap-1.5 text-meta text-[var(--fg-muted)] hover:text-[var(--brand)]">
        <span aria-hidden>→</span> همهٔ تیکت‌ها
      </Link>
      <section className="glass rounded-2xl border border-[var(--border-subtle)] p-5 sm:p-7">
        <h1 className="font-display text-2xl font-bold">تیکت تازه</h1>
        <p className="mt-1.5 mb-6 text-meta leading-7 text-[var(--fg-muted)]">
          جواب رو همین‌جا تو «پشتیبانی» می‌بینید. معمولاً همون روز کاری جواب می‌دیم.
        </p>
        <NewTicketForm
          defaultOrder={defaultOrder}
          orders={orders.map((o) => ({
            number: o.number,
            label: `${o.number}${o.firstItem ? ` · ${o.firstItem}` : ""}`,
          }))}
        />
      </section>
    </div>
  );
}
