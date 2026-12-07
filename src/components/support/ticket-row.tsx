import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { formatRelative } from "@/lib/utils";
import { CUSTOMER_TICKET_STATUS, TICKET_CATEGORIES } from "@/modules/support/copy";
import type { TicketRow as Row } from "@/modules/support/queries";

/** یک ردیف در فهرست تیکت‌های مشتری؛ کل ردیف لینک است */
export function TicketRow({ ticket }: { ticket: Row }) {
  const status = CUSTOMER_TICKET_STATUS[ticket.status];
  return (
    <Link
      href={`/account/tickets/${encodeURIComponent(ticket.number)}`}
      className="flex min-w-0 items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] p-3.5 transition-colors hover:border-[var(--border-brand)] sm:gap-4 sm:p-4"
    >
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span dir="ltr" className="whitespace-nowrap font-mono text-meta font-semibold text-[var(--fg-primary)]">
            {ticket.number}
          </span>
          <span className="text-micro text-[var(--fg-subtle)]">{TICKET_CATEGORIES[ticket.category]}</span>
          {ticket.unread && (
            <Badge size="sm" tone="brand">جواب تازه</Badge>
          )}
        </span>
        <span className="mt-1 block truncate text-sm text-[var(--fg-secondary)]">{ticket.subject}</span>
        <span className="num mt-0.5 block text-micro text-[var(--fg-subtle)]">{formatRelative(ticket.lastMessageAt)}</span>
      </span>
      <Badge size="sm" tone={status.tone}>{status.label}</Badge>
    </Link>
  );
}
