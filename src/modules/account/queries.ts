import "server-only";

import { desc, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { orders } from "@/db/schema";
import { ORDER_STATUS, ORDER_TYPE, PAYMENT_STATUS, type ToneKey } from "@/lib/constants";

export type AccountOrderRow = {
  number: string;
  typeLabel: string;
  statusLabel: string;
  statusTone: ToneKey;
  paymentLabel: string | null;
  paymentTone: ToneKey;
  createdAt: string;
  itemCount: number;
  total: number;
  /** نام اولین قلم برای پیش‌نمایش در فهرست */
  firstItem: string | null;
};

/**
 * پرونده‌های یک شماره، تازه‌ترین اول.
 *
 * با شمارهٔ تماسِ ثبت‌شده در پرونده جست‌وجو می‌شود، نه شناسهٔ مشتری: هر
 * درخواستی که با این شماره ثبت شده — حتی پیش از ساختن حساب — مال صاحب همین
 * شماره است، و او با کد پیامکی این را ثابت کرده.
 */
export async function listCustomerOrders(phone: string): Promise<AccountOrderRow[]> {
  const rows = await db
    .select({
      number: orders.number,
      type: orders.type,
      status: orders.status,
      paymentStatus: orders.paymentStatus,
      createdAt: orders.createdAt,
      total: orders.total,
      itemCount: sql<number>`(select count(*)::int from order_items oi where oi.order_id = ${orders.id})`,
      firstItem: sql<string | null>`(select oi.product_name from order_items oi where oi.order_id = ${orders.id} limit 1)`,
    })
    .from(orders)
    .where(eq(orders.contactPhone, phone))
    .orderBy(desc(orders.createdAt))
    .limit(100);

  return rows.map((row) => {
    const status = ORDER_STATUS[row.status];
    const payment = PAYMENT_STATUS[row.paymentStatus];
    return {
      number: row.number,
      typeLabel: ORDER_TYPE[row.type].label,
      statusLabel: status.label,
      statusTone: status.tone,
      // «بدون پرداخت آنلاین» برای مشتری خبری ندارد؛ فقط وضعیت‌های معنادار نشان داده می‌شوند
      paymentLabel: row.paymentStatus === "NOT_APPLICABLE" ? null : payment.label,
      paymentTone: payment.tone,
      createdAt: row.createdAt.toISOString(),
      itemCount: row.itemCount,
      total: row.total,
      firstItem: row.firstItem,
    };
  });
}
