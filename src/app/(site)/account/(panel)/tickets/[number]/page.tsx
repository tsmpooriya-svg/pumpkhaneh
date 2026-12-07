import Link from "next/link";
import { notFound } from "next/navigation";

import { ReplyForm } from "@/components/support/reply-form";
import { TicketThread } from "@/components/support/ticket-thread";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";
import { requireCustomerPage } from "@/modules/account/session";
import { closeTicketAsCustomer } from "@/modules/support/actions";
import { CUSTOMER_TICKET_STATUS, TICKET_CATEGORIES } from "@/modules/support/copy";
import { getCustomerTicket, markTicketRead } from "@/modules/support/queries";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function AccountTicketPage({
  params,
  searchParams,
}: {
  params: Promise<{ number: string }>;
  searchParams: SearchParams;
}) {
  const { number: raw } = await params;
  const number = decodeURIComponent(raw);
  const customer = await requireCustomerPage(`/account/tickets/${encodeURIComponent(number)}`);
  const [ticket, query] = await Promise.all([getCustomerTicket(customer.id, number), searchParams]);
  if (!ticket) notFound();
  await markTicketRead(ticket.id, "customer");

  const status = CUSTOMER_TICKET_STATUS[ticket.status];
  const closed = ticket.status === "CLOSED";

  return (
    <div className="space-y-5">
      <Link href="/account/tickets" className="inline-flex items-center gap-1.5 text-meta text-[var(--fg-muted)] hover:text-[var(--brand)]">
        <span aria-hidden>→</span> همهٔ تیکت‌ها
      </Link>

      {query.new === "1" && (
        <p className="rounded-xl border border-[var(--border-brand)] bg-[var(--brand-soft)] px-5 py-3.5 text-sm font-medium text-[var(--brand-text)]" role="status">
          تیکتتون ثبت شد. جواب کارشناس همین‌جا میاد.
        </p>
      )}

      <section className="glass rounded-2xl border border-[var(--border-subtle)] p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-5">
          <div className="min-w-0">
            <p className="text-micro font-medium tracking-wide text-[var(--fg-subtle)]">
              {TICKET_CATEGORIES[ticket.category]} · <span dir="ltr" className="font-mono">{ticket.number}</span> ·{" "}
              <span className="num">{formatDate(ticket.createdAt)}</span>
            </p>
            <h1 className="mt-2 font-display text-xl font-bold sm:text-2xl">{ticket.subject}</h1>
            {ticket.orderNumber && (
              <Link
                href={`/account/orders/${encodeURIComponent(ticket.orderNumber)}`}
                className="mt-2 inline-block text-meta text-[var(--brand)] hover:underline"
              >
                دربارهٔ سفارش <span dir="ltr" className="font-mono">{ticket.orderNumber}</span>
              </Link>
            )}
          </div>
          <Badge tone={status.tone}>{status.label}</Badge>
        </div>

        <div className="py-6">
          <TicketThread messages={ticket.messages} viewer="customer" />
        </div>

        <div className="border-t border-[var(--border-hairline)] pt-5">
          <ReplyForm side="customer" number={ticket.number} closed={closed} />
          {!closed && (
            <form action={closeTicketAsCustomer} className="mt-4">
              <input type="hidden" name="number" value={ticket.number} />
              <Button type="submit" variant="ghost" size="sm">مشکلم حل شد، تیکت رو ببند</Button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
