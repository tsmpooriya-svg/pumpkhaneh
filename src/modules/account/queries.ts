/**
 * خواندنی‌های حساب مشتری. هر پرسش با شناسهٔ مشتری محدود می‌شود؛ هیچ مسیری
 * پرونده را فقط با شماره یا شناسه‌اش برنمی‌گرداند. یادداشت داخلی، IP و
 * کارشناس مسئول هرگز از اینجا بیرون نمی‌روند.
 */
import "server-only";

import { and, asc, count, desc, eq, inArray, notInArray } from "drizzle-orm";

import { db } from "@/db";
import { customerAddresses, orderItems, orders, type OrderStatus, type OrderType } from "@/db/schema";
import { ORDER_CLOSED_STATUSES } from "@/lib/constants";

export type AccountOrderRow = {
  id: string;
  number: string;
  type: OrderType;
  status: OrderStatus;
  total: number;
  createdAt: Date;
  itemCount: number;
  firstItem: string | null;
  firstImage: string | null;
};

export async function listCustomerOrders(customerId: string, limit = 100): Promise<AccountOrderRow[]> {
  const rows = await db
    .select({
      id: orders.id,
      number: orders.number,
      type: orders.type,
      status: orders.status,
      total: orders.total,
      createdAt: orders.createdAt,
    })
    .from(orders)
    .where(eq(orders.customerId, customerId))
    .orderBy(desc(orders.createdAt))
    .limit(limit);

  if (rows.length === 0) return [];

  const items = await db
    .select({ orderId: orderItems.orderId, name: orderItems.productName, image: orderItems.imageUrl })
    .from(orderItems)
    .where(inArray(orderItems.orderId, rows.map((r) => r.id)))
    .orderBy(asc(orderItems.id));

  const byOrder = new Map<string, { name: string; image: string | null }[]>();
  for (const item of items) {
    const list = byOrder.get(item.orderId) ?? [];
    list.push(item);
    byOrder.set(item.orderId, list);
  }

  return rows.map((row) => {
    const list = byOrder.get(row.id) ?? [];
    return {
      ...row,
      itemCount: list.length,
      firstItem: list[0]?.name ?? null,
      firstImage: list.find((i) => i.image)?.image ?? null,
    };
  });
}

export async function countOpenOrders(customerId: string) {
  const [open] = await db
    .select({ n: count() })
    .from(orders)
    .where(and(eq(orders.customerId, customerId), notInArray(orders.status, ORDER_CLOSED_STATUSES)));
  const [all] = await db.select({ n: count() }).from(orders).where(eq(orders.customerId, customerId));
  return { open: open?.n ?? 0, all: all?.n ?? 0 };
}

export async function getCustomerOrder(customerId: string, number: string) {
  const [order] = await db
    .select({
      id: orders.id,
      number: orders.number,
      type: orders.type,
      status: orders.status,
      contactName: orders.contactName,
      contactPhone: orders.contactPhone,
      contactCity: orders.contactCity,
      note: orders.note,
      subtotal: orders.subtotal,
      discount: orders.discount,
      shipping: orders.shipping,
      tax: orders.tax,
      total: orders.total,
      createdAt: orders.createdAt,
      quotedAt: orders.quotedAt,
      quoteValidUntil: orders.quoteValidUntil,
      confirmedAt: orders.confirmedAt,
      completedAt: orders.completedAt,
      updatedAt: orders.updatedAt,
    })
    .from(orders)
    .where(and(eq(orders.customerId, customerId), eq(orders.number, number)))
    .limit(1);
  if (!order) return null;

  const items = await db
    .select({
      id: orderItems.id,
      productName: orderItems.productName,
      productSlug: orderItems.productSlug,
      imageUrl: orderItems.imageUrl,
      quantity: orderItems.quantity,
      unit: orderItems.unit,
      unitPrice: orderItems.unitPrice,
      quotedUnitPrice: orderItems.quotedUnitPrice,
      lineTotal: orderItems.lineTotal,
    })
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id))
    .orderBy(asc(orderItems.id));

  return { ...order, items };
}

export async function listAddresses(customerId: string) {
  return db
    .select()
    .from(customerAddresses)
    .where(eq(customerAddresses.customerId, customerId))
    .orderBy(desc(customerAddresses.isDefault), asc(customerAddresses.createdAt));
}
