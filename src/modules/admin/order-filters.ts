/**
 * خواندن فیلترهای فهرست سفارش‌ها از نشانی صفحه.
 *
 * صفحهٔ فهرست و خروجی اکسل هر دو از همین تابع می‌خوانند تا فایل دانلودی دقیقاً
 * همان چیزی باشد که مدیر روی صفحه می‌بیند. مقدارهای ناشناخته (مثلاً
 * `?status=foo`) دور ریخته می‌شوند، نه اینکه به enum پایگاه داده برسند و صفحه
 * را با خطا بیاندازند.
 */
import { orderStatusEnum, orderTypeEnum, type OrderStatus, type OrderType } from "@/db/schema";

import type { OrderListFilters } from "./queries";

type RawParams = Record<string, string | string[] | undefined>;

/** بازه‌هایی که در فیلتر «زمان ثبت» پیشنهاد می‌شوند (روز) */
export const ORDER_PERIOD_DAYS = [1, 7, 30, 90] as const;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

const isStatus = (v: string | undefined): v is OrderStatus =>
  (orderStatusEnum.enumValues as readonly string[]).includes(v ?? "");

const isType = (v: string | undefined): v is OrderType =>
  (orderTypeEnum.enumValues as readonly string[]).includes(v ?? "");

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isAssignee = (v: string | undefined): v is string => v === "none" || UUID.test(v ?? "");

const isPeriod = (n: number): boolean => (ORDER_PERIOD_DAYS as readonly number[]).includes(n);

export type ParsedOrderFilters = OrderListFilters & { page: number; open: boolean; stale: boolean; unpaid: boolean };

export function parseOrderFilters(params: RawParams): ParsedOrderFilters {
  const status = first(params.status);
  const type = first(params.type);
  const days = Number(first(params.days));
  const assignee = first(params.assignee);

  return {
    q: first(params.q)?.trim() || undefined,
    status: isStatus(status) ? status : undefined,
    type: isType(type) ? type : undefined,
    assignee: isAssignee(assignee) ? assignee : undefined,
    open: first(params.open) === "1",
    stale: first(params.stale) === "1",
    days: isPeriod(days) ? days : undefined,
    unpaid: first(params.unpaid) === "1",
    page: Math.max(1, Number(first(params.page) ?? 1) || 1),
  };
}

/** همان فیلترها به شکل پارامتر نشانی (برای لینک‌ها، فرم جستجو و خروجی) */
export function orderFilterQuery(filters: OrderListFilters): Record<string, string | undefined> {
  return {
    q: filters.q,
    status: filters.status,
    type: filters.type,
    assignee: filters.assignee,
    open: filters.open ? "1" : undefined,
    stale: filters.stale ? "1" : undefined,
    days: filters.days ? String(filters.days) : undefined,
    unpaid: filters.unpaid ? "1" : undefined,
  };
}
