/**
 * صندوق تیکت‌ها — دو ستونه: فهرست با فیلتر وضعیت، و گفت‌وگوی تیکت انتخاب‌شده.
 * ساختار از 21st.dev «Support Inbox» (infiniterraetincelle)، با ظاهر خود پنل.
 */
import Link from "next/link";

import { TicketStatusPicker } from "@/components/admin/ticket-actions";
import { AdminPageHeader, EmptyState, Panel } from "@/components/admin/ui";
import { TicketChat } from "@/components/support/ticket-chat";
import { Badge } from "@/components/ui/badge";
import { Pagination } from "@/components/ui/pagination";
import type { TicketStatus } from "@/db/schema";
import { requirePageAccess } from "@/lib/auth";
import { canWrite } from "@/lib/constants";
import { buildQuery, cn, formatDate, formatRelative, toFaDigits } from "@/lib/utils";
import { STAFF_TICKET_STATUS, TICKET_CATEGORIES } from "@/modules/support/copy";
import { countTicketsByStatus, getTicket, listTickets, markTicketRead } from "@/modules/support/queries";
import { listReplyTemplates } from "@/modules/support/templates";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
export const dynamic = "force-dynamic";
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const STATUSES = Object.keys(STAFF_TICKET_STATUS) as TicketStatus[];

export default async function AdminTicketsPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requirePageAccess("messages");
  const params = await searchParams;
  const rawStatus = first(params.status);
  const status = STATUSES.includes(rawStatus as TicketStatus) ? (rawStatus as TicketStatus) : undefined;
  const page = Math.max(1, Number(first(params.page) ?? 1) || 1);
  const id = first(params.id);
  const q = first(params.q)?.trim() || undefined;

  const [{ items, total, pageCount }, counts, ticket, templates] = await Promise.all([
    listTickets({ status, q, page }),
    countTicketsByStatus(),
    id ? getTicket(id) : Promise.resolve(null),
    listReplyTemplates(),
  ]);
  if (ticket) await markTicketRead(ticket.id, "staff");

  const all = counts.OPEN + counts.ANSWERED + counts.CLOSED;
  const href = (patch: Record<string, string | number | undefined>) =>
    `/admin/tickets${buildQuery({ q, status, page: page === 1 ? undefined : page, id, ...patch })}`;
  const readOnly = !canWrite(user.role, "messages");

  return (
    <>
      <AdminPageHeader
        title="تیکت‌های پشتیبانی"
        description={`${toFaDigits(counts.OPEN)} تیکت منتظر جواب ما · ${toFaDigits(all)} تیکت در کل`}
        actions={
          <Link href="/admin/tickets/templates" className="inline-flex h-10 items-center gap-2 rounded-md border border-[var(--border-subtle)] px-3.5 text-meta font-medium text-[var(--fg-secondary)] transition-[color,background-color,border-color] hover:border-[var(--border-brand)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand)]">
            قالب‌های پاسخ
          </Link>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[22rem_1fr]">
        {/* فهرست */}
        <div className={cn("min-w-0 space-y-3", ticket && "hidden lg:block")}>
          <form action="/admin/tickets" role="search" className="flex gap-2">
            {status && <input type="hidden" name="status" value={status} />}
            <input
              type="search"
              name="q"
              defaultValue={q}
              aria-label="جستجوی تیکت‌ها"
              placeholder="شماره، موضوع، مشتری یا متن پیام…"
              className="h-10 min-w-0 flex-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 text-sm focus:border-[var(--brand)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)]"
            />
            <button type="submit" className="h-10 rounded-md bg-[var(--brand)] px-4 text-sm font-medium text-[var(--fg-on-brand)] hover:bg-[var(--brand-hover)]">
              جستجو
            </button>
          </form>
          <div className="flex flex-wrap gap-1.5">
            <Chip href={href({ status: undefined, page: undefined, id: undefined })} active={!status}>
              همه <span className="num opacity-70">{toFaDigits(all)}</span>
            </Chip>
            {STATUSES.map((key) => (
              <Chip key={key} href={href({ status: key, page: undefined, id: undefined })} active={status === key}>
                {STAFF_TICKET_STATUS[key].label} <span className="num opacity-70">{toFaDigits(counts[key])}</span>
              </Chip>
            ))}
          </div>

          <Panel padded={false}>
            {items.length === 0 ? (
              <EmptyState
                title={q ? "تیکتی با این عبارت پیدا نشد" : "تیکتی نیست"}
                description={q ? "واژهٔ کوتاه‌تر یا فقط بخشی از شمارهٔ مشتری را امتحان کنید." : undefined}
              />
            ) : (
              <ul className="divide-y divide-[var(--border-hairline)]">
                {items.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={href({ id: item.id })}
                      aria-current={item.id === ticket?.id ? "true" : undefined}
                      className={cn(
                        "block px-4 py-3.5 transition-colors hover:bg-[var(--bg-elev-2)]",
                        item.id === ticket?.id && "bg-[var(--brand-soft)]",
                      )}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-2">
                          {item.unread && <span className="size-2 shrink-0 rounded-full bg-[var(--brand)]" aria-label="خوانده‌نشده" />}
                          <span className="truncate text-sm font-medium">{item.customerName || item.customerPhone}</span>
                        </span>
                        <span className="num shrink-0 text-micro text-[var(--fg-subtle)]">{formatRelative(item.lastMessageAt)}</span>
                      </span>
                      <span className="mt-1 block truncate text-meta text-[var(--fg-secondary)]">{item.subject}</span>
                      <span className="mt-1.5 flex items-center gap-2">
                        <Badge size="sm" tone={STAFF_TICKET_STATUS[item.status].tone}>{STAFF_TICKET_STATUS[item.status].label}</Badge>
                        <span className="text-micro text-[var(--fg-subtle)]">{TICKET_CATEGORIES[item.category]}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Pagination page={page} pageCount={pageCount} buildHref={(n) => href({ page: n === 1 ? undefined : n })} />
          <p className="sr-only">{toFaDigits(total)} تیکت</p>
        </div>

        {/* گفت‌وگو */}
        <div className={cn("min-w-0", !ticket && "hidden lg:block")}>
          {!ticket ? (
            <Panel>
              <EmptyState title="یک تیکت انتخاب کنید" description="گفت‌وگو و جعبهٔ جواب این‌جا باز می‌شود." />
            </Panel>
          ) : (
            <Panel padded={false}>
              <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-hairline)] px-5 py-4">
                <div className="min-w-0">
                  <Link href={href({ id: undefined })} className="mb-2 inline-flex items-center gap-1 text-micro text-[var(--fg-muted)] hover:text-[var(--brand)] lg:hidden">
                    <span aria-hidden>→</span> همهٔ تیکت‌ها
                  </Link>
                  <h2 className="font-display text-base font-bold">{ticket.subject}</h2>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-micro text-[var(--fg-subtle)]">
                    <span dir="ltr" className="font-mono">{ticket.number}</span>
                    <span>{TICKET_CATEGORIES[ticket.category]}</span>
                    <Link href={`/admin/customers/${ticket.customerId}`} className="hover:text-[var(--brand)]">
                      {ticket.customerName || "مشتری"}
                    </Link>
                    <a href={`tel:${ticket.customerPhone}`} dir="ltr" className="font-mono hover:text-[var(--brand)]">
                      {ticket.customerPhone}
                    </a>
                    {ticket.orderId && ticket.orderNumber && (
                      <Link href={`/admin/orders/${ticket.orderId}`} className="hover:text-[var(--brand)]">
                        سفارش <span dir="ltr" className="font-mono">{ticket.orderNumber}</span>
                      </Link>
                    )}
                    <span className="inline-flex items-center gap-1 whitespace-nowrap" dir="rtl">
                      <span>تاریخ ثبت:</span>
                      <time dateTime={new Date(ticket.createdAt).toISOString()} className="num">{formatDate(ticket.createdAt)}</time>
                    </span>
                    {ticket.satisfactionRating !== null && (
                      <span className="inline-flex items-center gap-1 whitespace-nowrap" aria-label={`رضایت مشتری: ${toFaDigits(ticket.satisfactionRating)} از ۵`}>
                        <span>رضایت مشتری:</span>
                        <span className="tracking-[0.12em] text-[var(--brand)]" aria-hidden>
                          {"★".repeat(ticket.satisfactionRating)}
                          <span className="text-[var(--fg-subtle)]">{"☆".repeat(5 - ticket.satisfactionRating)}</span>
                        </span>
                      </span>
                    )}
                  </p>
                  {ticket.satisfactionRating !== null && ticket.satisfactionComment && (
                    <p className="mt-2 max-w-full break-words rounded-lg border border-[color-mix(in_oklab,var(--border-brand)_45%,var(--border-subtle))] bg-[color-mix(in_oklab,var(--brand-soft)_35%,transparent)] px-3 py-2 text-micro text-[var(--fg-secondary)]">
                      <span className="font-medium text-[var(--brand-text)]">نظر مشتری: </span>
                      «{ticket.satisfactionComment}»
                    </p>
                  )}
                </div>
                <TicketStatusPicker ticketId={ticket.id} status={ticket.status} disabled={readOnly} />
              </header>
              <TicketChat
                key={ticket.id}
                viewer="staff"
                messages={ticket.messages}
                ticketId={ticket.id}
                customerName={ticket.customerName}
                templates={templates}
                readOnly={readOnly}
                presence={ticket.presence}
              />
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={
        "rounded-full border px-3 py-1.5 text-micro font-medium transition-[color,background-color,border-color,box-shadow,transform] " +
        (active
          ? "border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]"
          : "border-[var(--border-subtle)] text-[var(--fg-muted)] hover:border-[var(--border-brand)] hover:text-[var(--brand)]")
      }
    >
      {children}
    </Link>
  );
}
