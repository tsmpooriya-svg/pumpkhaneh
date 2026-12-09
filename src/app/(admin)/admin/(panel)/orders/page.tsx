import Link from "next/link";

import { AdminPageHeader, DataTable, Panel, StatusBadge, Td, Tr } from "@/components/admin/ui";
import { RecordDeleteButton } from "@/components/admin/record-delete";
import { Pagination } from "@/components/ui/pagination";
import type { OrderStatus } from "@/db/schema";
import { ORDER_PRIORITY, ORDER_SOURCE, ORDER_STALE_HOURS, ORDER_STATUS, ORDER_TYPE } from "@/lib/constants";
import { buildQuery, formatDateTime, formatPrice, formatRelative, toFaDigits } from "@/lib/utils";
import { ORDER_PERIOD_DAYS, orderFilterQuery, parseOrderFilters } from "@/modules/admin/order-filters";
import { listOrders, staleOrderCutoff } from "@/modules/admin/queries";
import { requirePageAccess } from "@/lib/auth";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export const dynamic = "force-dynamic";

const PERIOD_LABEL: Record<(typeof ORDER_PERIOD_DAYS)[number], string> = {
  1: "۲۴ ساعت اخیر",
  7: "۷ روز اخیر",
  30: "۳۰ روز اخیر",
  90: "۳ ماه اخیر",
};

export default async function AdminOrdersPage({ searchParams }: { searchParams: SearchParams }) {
  await requirePageAccess("orders");

  const filters = parseOrderFilters(await searchParams);

  const { items, total, page, pageCount } = await listOrders(filters);
  const staleBefore = staleOrderCutoff();

  const buildHref = (overrides: Record<string, string | undefined>) =>
    `/admin/orders${buildQuery({ ...orderFilterQuery(filters), ...overrides })}`;

  const exportHref = `/admin/orders/export${buildQuery(orderFilterQuery(filters))}`;

  // فیلدهای پنهان فرم جستجو: همهٔ فیلترهای فعال جز خود عبارت جستجو
  const hiddenFilters = Object.entries(orderFilterQuery(filters)).filter(
    (entry): entry is [string, string] => entry[0] !== "q" && Boolean(entry[1]),
  );

  return (
    <>
      <AdminPageHeader
        title="سفارش‌ها و استعلام‌ها"
        description={`${toFaDigits(total)} پرونده ثبت شده است. برای مشاهده جزئیات و ثبت پیش‌فاکتور روی شماره پرونده کلیک کنید.`}
        actions={
          <a
            href={exportHref}
            download
            className="flex h-10 items-center gap-2 rounded-md border border-[var(--border-subtle)] px-4 text-sm transition-colors hover:border-[var(--border-brand)] hover:text-[var(--brand)]"
          >
            <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
              <path d="M8 2.5v8M4.5 7 8 10.5 11.5 7M3 13.5h10" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            خروجی اکسل
          </a>
        }
      />

      {/* فیلترها */}
      <div className="mb-4 space-y-3">
        <form action="/admin/orders" className="flex flex-wrap gap-2">
          <input
            type="search"
            name="q"
            defaultValue={filters.q}
            placeholder="جستجوی شماره پرونده، نام، تلفن یا شرکت…"
            className="h-10 min-w-56 flex-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 text-sm outline-none transition-colors focus:border-[var(--brand)]"
          />
          {hiddenFilters.map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))}
          <button
            type="submit"
            className="h-10 shrink-0 rounded-md bg-[var(--brand)] px-5 text-sm font-medium text-[var(--fg-on-brand)] transition-colors hover:bg-[var(--brand-hover)]"
          >
            جستجو
          </button>
        </form>

        <div className="flex flex-wrap gap-1.5">
          <FilterChip
            href={buildHref({ status: undefined, open: undefined, stale: undefined, page: undefined })}
            active={!filters.status && !filters.open && !filters.stale}
          >
            همه
          </FilterChip>
          <FilterChip
            href={buildHref({ open: "1", status: undefined, stale: undefined, page: undefined })}
            active={filters.open}
          >
            نیازمند اقدام
          </FilterChip>
          <FilterChip
            href={buildHref({ stale: "1", status: undefined, open: undefined, page: undefined })}
            active={filters.stale}
          >
            {`بی‌پاسخ بیش از ${toFaDigits(ORDER_STALE_HOURS)} ساعت`}
          </FilterChip>
          {(Object.keys(ORDER_STATUS) as OrderStatus[]).map((status) => (
            <FilterChip
              key={status}
              href={buildHref({ status, open: undefined, stale: undefined, page: undefined })}
              active={filters.status === status}
            >
              {ORDER_STATUS[status].label}
            </FilterChip>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          <FilterChip href={buildHref({ type: undefined, page: undefined })} active={!filters.type}>
            هر دو نوع
          </FilterChip>
          <FilterChip href={buildHref({ type: "QUOTE", page: undefined })} active={filters.type === "QUOTE"}>
            استعلام قیمت
          </FilterChip>
          <FilterChip href={buildHref({ type: "ORDER", page: undefined })} active={filters.type === "ORDER"}>
            ثبت سفارش
          </FilterChip>
          <FilterChip
            href={buildHref({ assignee: filters.assignee === "none" ? undefined : "none", page: undefined })}
            active={filters.assignee === "none"}
          >
            بدون کارشناس
          </FilterChip>
          <FilterChip
            href={buildHref({ unpaid: filters.unpaid ? undefined : "1", page: undefined })}
            active={filters.unpaid}
          >
            خرید قطعی، پول نرسیده
          </FilterChip>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <FilterChip href={buildHref({ days: undefined, page: undefined })} active={!filters.days}>
            همهٔ زمان‌ها
          </FilterChip>
          {ORDER_PERIOD_DAYS.map((days) => (
            <FilterChip
              key={days}
              href={buildHref({ days: String(days), page: undefined })}
              active={filters.days === days}
            >
              {PERIOD_LABEL[days]}
            </FilterChip>
          ))}
        </div>
      </div>

      <Panel padded={false}>
        <DataTable
          head={["شماره / اولویت", "مشتری", "نوع و منبع", "وضعیت", "کارشناس", "مبلغ", "ثبت", ""]}
          empty={items.length === 0}
        >
          {items.map((order) => (
            <Tr key={order.id}>
              <Td>
                <Link
                  href={`/admin/orders/${order.id}`}
                  className="font-mono text-xs font-semibold text-[var(--brand)] transition-opacity hover:opacity-80"
                  dir="ltr"
                >
                  {order.number}
                </Link>
                <span className="mt-1.5 block">
                  <StatusBadge map={ORDER_PRIORITY} value={order.priority} />
                </span>
              </Td>

              <Td>
                <span className="block font-medium">{order.contactName}</span>
                <a
                  href={`tel:${order.contactPhone}`}
                  className="mt-0.5 block font-mono text-micro text-[var(--fg-muted)] transition-colors hover:text-[var(--brand)]"
                  dir="ltr"
                >
                  {order.contactPhone}
                </a>
                {order.contactCompany && (
                  <span className="mt-0.5 block text-micro text-[var(--fg-subtle)]">
                    {order.contactCompany}
                  </span>
                )}
              </Td>

              <Td>
                <StatusBadge map={ORDER_TYPE} value={order.type} />
                <span className="mt-1 block text-micro text-[var(--fg-subtle)]">
                  {ORDER_SOURCE[order.source].label} · {toFaDigits(order.itemCount)} قلم
                </span>
              </Td>

              <Td>
                <StatusBadge map={ORDER_STATUS} value={order.status} />
              </Td>

              <Td className="text-xs">
                {order.assigneeName ?? (
                  <span className="text-[var(--warn-text)]">ارجاع نشده</span>
                )}
              </Td>

              <Td className="whitespace-nowrap text-xs">
                {order.total > 0 ? formatPrice(order.total, { withUnit: false }) : "—"}
              </Td>

              <Td className="whitespace-nowrap">
                <span className="block text-micro text-[var(--fg-secondary)]">
                  {formatRelative(order.createdAt)}
                </span>
                <span className="mt-0.5 block text-micro text-[var(--fg-subtle)]">
                  {formatDateTime(order.createdAt)}
                </span>
                {order.status === "NEW" && order.createdAt < staleBefore && (
                  <span className="mt-0.5 block text-micro font-medium text-[var(--warn-text)]">بی‌پاسخ مانده</span>
                )}
              </Td>

              <Td className="w-12">
                <RecordDeleteButton kind="order" id={order.id} name={order.number} />
              </Td>
            </Tr>
          ))}
        </DataTable>
      </Panel>

      <Pagination page={page} pageCount={pageCount} buildHref={(n) => buildHref({ page: String(n) })} />
    </>
  );
}

function FilterChip({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={
        "rounded-full border px-3 py-1.5 text-micro font-medium transition-all duration-200 " +
        (active
          ? "border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]"
          : "border-[var(--border-subtle)] text-[var(--fg-muted)] hover:border-[var(--border-brand)] hover:text-[var(--brand)]")
      }
    >
      {children}
    </Link>
  );
}
