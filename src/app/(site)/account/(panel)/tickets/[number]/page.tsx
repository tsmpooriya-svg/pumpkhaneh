import Link from "next/link";
import { notFound } from "next/navigation";

import { TicketChat } from "@/components/support/ticket-chat";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import { requireCustomerPage } from "@/modules/account/session";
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
      {query.new === "1" && (
        <p className="rounded-xl border border-[var(--border-brand)] bg-[var(--brand-soft)] px-5 py-3.5 text-sm font-medium text-[var(--brand-text)]" role="status">
          تیکتتون ثبت شد. جواب کارشناس همین‌جا میاد.
        </p>
      )}

      <section className="glass overflow-hidden rounded-2xl border border-[var(--border-subtle)]">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-hairline)] px-5 pb-4 pt-4 sm:px-6 sm:pt-5">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-micro font-medium tracking-wide text-[var(--fg-subtle)]">
              <span>{TICKET_CATEGORIES[ticket.category]}</span>
              <span aria-hidden>·</span>
              <span dir="ltr" className="font-mono">{ticket.number}</span>
              <span aria-hidden>·</span>
              <span className="inline-flex items-center gap-1 whitespace-nowrap" dir="rtl">
                <span className="text-[var(--fg-subtle)]">تاریخ ثبت:</span>
                <time dateTime={new Date(ticket.createdAt).toISOString()} className="num">{formatDate(ticket.createdAt)}</time>
              </span>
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

        <TicketChat
          key={ticket.number}
          viewer="customer"
          messages={ticket.messages}
          number={ticket.number}
          closed={closed}
          satisfactionRating={ticket.satisfactionRating}
          presence={ticket.presence}
        />
      </section>
    </div>
  );
}
