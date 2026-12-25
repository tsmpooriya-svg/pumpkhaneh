import { ButtonLink } from "@/components/ui/button";
import { TicketRow } from "@/components/support/ticket-row";
import { requireCustomerPage } from "@/modules/account/session";
import { listCustomerTickets } from "@/modules/support/queries";

export default async function AccountTicketsPage() {
  const customer = await requireCustomerPage("/account/tickets");
  const tickets = await listCustomerTickets(customer.id);
  const open = tickets.filter((t) => t.status !== "CLOSED");
  const closed = tickets.filter((t) => t.status === "CLOSED");

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">پشتیبانی</h1>
          <p className="mt-1.5 text-meta text-[var(--fg-muted)]">
            اگه سؤال یا مشکلی دارید، تیکت ثبت کنید. جوابش رو همین‌جا می‌بینید.
          </p>
        </div>
        <ButtonLink href="/account/tickets/new" size="lg" iconStart={<span aria-hidden>+</span>}>
          تیکت تازه
        </ButtonLink>
      </header>

      {tickets.length === 0 ? (
        <div className="glass rounded-2xl border border-[var(--border-subtle)] p-6 text-center">
          <p className="font-display text-base font-bold">هنوز تیکتی ثبت نکردید</p>
          <p className="mt-2 text-meta leading-7 text-[var(--fg-muted)]">
            دربارهٔ سفارش، قطعهٔ مناسب دستگاهتون یا ارسال، هر سؤالی دارید بپرسید.
          </p>
        </div>
      ) : (
        <>
          {open.length > 0 && <Group title="باز" tickets={open} />}
          {closed.length > 0 && <Group title="بسته‌شده" tickets={closed} />}
        </>
      )}
    </div>
  );
}

function Group({ title, tickets }: { title: string; tickets: Awaited<ReturnType<typeof listCustomerTickets>> }) {
  return (
    <section>
      <h2 className="mb-3 text-meta font-semibold text-[var(--fg-muted)]">{title}</h2>
      <div className="grid gap-2.5 xl:grid-cols-2">
        {tickets.map((ticket) => (
          <TicketRow key={ticket.id} ticket={ticket} />
        ))}
      </div>
    </section>
  );
}
