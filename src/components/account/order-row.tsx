import Link from "next/link";

import { Thumb } from "@/components/account/thumb";
import { Badge } from "@/components/ui/badge";
import { ORDER_TYPE } from "@/lib/constants";
import { formatDate, formatPrice, toFaDigits } from "@/lib/utils";
import type { AccountOrderRow } from "@/modules/account/queries";
import { CUSTOMER_STATUS } from "@/modules/account/status-copy";

/** یک ردیف فشرده در فهرست سفارش‌ها؛ کل ردیف لینک است */
export function OrderRow({ order }: { order: AccountOrderRow }) {
  const status = CUSTOMER_STATUS[order.status];
  const more = order.itemCount > 1 ? ` و ${toFaDigits(order.itemCount - 1)} قلم دیگه` : "";
  return (
    <Link
      href={`/account/orders/${encodeURIComponent(order.number)}`}
      className="group flex min-w-0 items-center gap-3 rounded-xl sm:gap-4 border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] p-3.5 transition-colors hover:border-[var(--border-brand)] sm:p-4"
    >
      <span className="grid size-12 shrink-0 sm:size-14 place-items-center overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elev-2)]">
        <Thumb src={order.firstImage} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span dir="ltr" className="whitespace-nowrap font-mono text-meta font-semibold text-[var(--fg-primary)]">
            {order.number}
          </span>
          <Badge size="sm" tone={ORDER_TYPE[order.type].tone}>
            {order.type === "QUOTE" ? "استعلام" : "سفارش"}
          </Badge>
        </span>
        <span className="mt-1 block truncate text-sm text-[var(--fg-secondary)]">
          {order.firstItem ? `${order.firstItem}${more}` : "بدون قلم"}
        </span>
        <span className="num mt-0.5 block text-micro text-[var(--fg-subtle)]">{formatDate(order.createdAt)}</span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-2">
        <Badge size="sm" tone={status.tone}>
          {status.label}
        </Badge>
        {order.total > 0 && (
          <span className="num text-meta font-semibold text-[var(--fg-primary)]">{formatPrice(order.total)}</span>
        )}
      </span>
    </Link>
  );
}
