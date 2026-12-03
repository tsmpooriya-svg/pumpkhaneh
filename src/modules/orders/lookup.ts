/**
 * =============================================================================
 *  پیگیری سفارش — لایهٔ خواندن
 * =============================================================================
 *  مشتری حساب کاربری ندارد، پس «اثبات مالکیت» همان دو چیزی است که فقط خودش
 *  دارد: شمارهٔ پرونده‌ای که پس از ثبت دیده و شمارهٔ تماسی که وارد کرده. هر دو
 *  باید با هم بخوانند؛ یکی به‌تنهایی هیچ چیزی را باز نمی‌کند.
 *
 *  آنچه برمی‌گردد عمداً محدود است: یادداشت داخلی، کارشناس مسئول، IP و متن
 *  رویدادهای پنل (که ممکن است نام همکار یا توضیح داخلی داشته باشد) هرگز به
 *  مشتری نشان داده نمی‌شود. خط زمانی از روی نوع رویداد و وضعیت ساخته می‌شود،
 *  نه از روی متن آن.
 * =============================================================================
 */
import "server-only";

import { and, asc, eq } from "drizzle-orm";

import { db } from "@/db";
import { orderEvents, orderItems, orders, type OrderStatus } from "@/db/schema";
import { ORDER_STATUS, ORDER_TYPE, PAYMENT_STATUS } from "@/lib/constants";
import { zarinpalConfigured } from "@/lib/payments/zarinpal";
import { normalizePhone } from "@/lib/utils";
import { getSiteSettings } from "@/modules/settings/queries";

import { normalizeOrderNumber, type TrackStage, type TrackedOrder } from "./tracking-types";

/**
 * مراحلی که مشتری می‌بیند. گردش‌کار پنل ده وضعیت دارد؛ برای مشتری چند
 * وضعیتِ پشت‌صحنه در یک مرحله جمع می‌شوند.
 */
const STAGES: { key: string; label: string; description: string; statuses: OrderStatus[] }[] = [
  { key: "received", label: "ثبت درخواست", description: "درخواستتون به دست ما رسید.", statuses: ["NEW"] },
  { key: "review", label: "بررسی کارشناس", description: "مشخصات و موجودی در حال بررسیه.", statuses: ["REVIEWING"] },
  {
    key: "quote",
    label: "پیش‌فاکتور",
    description: "قیمت نهایی اعلام شده و منتظر تأیید شماست.",
    statuses: ["QUOTED", "AWAITING_CUSTOMER"],
  },
  {
    key: "prepare",
    label: "تأیید و آماده‌سازی",
    description: "سفارش قطعی شده و در حال تأمین و بسته‌بندیه.",
    statuses: ["CONFIRMED", "IN_PROGRESS"],
  },
  { key: "shipped", label: "ارسال", description: "کالا تحویل باربری شده.", statuses: ["SHIPPED"] },
  { key: "done", label: "تحویل", description: "پرونده با موفقیت بسته شد.", statuses: ["COMPLETED"] },
];

/** وضعیت‌هایی که پرداخت پیش‌فاکتور در آن‌ها معنا دارد */
const PAYABLE_STATUSES: OrderStatus[] = ["QUOTED", "AWAITING_CUSTOMER", "CONFIRMED"];

/** پرداخت آنلاین هم از پنل روشن باشد، هم کلید درگاه تنظیم شده باشد */
export async function onlinePaymentEnabled(): Promise<boolean> {
  if (!zarinpalConfigured()) return false;
  const settings = await getSiteSettings();
  return settings.features.onlinePayment;
}

type OrderRow = typeof orders.$inferSelect;

/** ردیف سفارش را با شمارهٔ پرونده و تلفن پیدا می‌کند — هر دو باید بخوانند */
export async function findOrderForCustomer(numberInput: string, phoneInput: string): Promise<OrderRow | null> {
  const number = normalizeOrderNumber(numberInput);
  const phone = normalizePhone(phoneInput);
  if (!number || !phone) return null;

  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.number, number), eq(orders.contactPhone, phone)))
    .limit(1);
  return order ?? null;
}

export function isPayable(order: OrderRow, now = new Date()): boolean {
  if (!PAYABLE_STATUSES.includes(order.status)) return false;
  if (order.total <= 0) return false;
  if (order.paymentStatus === "PAID" || order.paymentStatus === "REFUNDED" || order.paymentStatus === "PARTIALLY_PAID") {
    return false;
  }
  if (order.quoteValidUntil && order.quoteValidUntil.getTime() < now.getTime()) return false;
  return true;
}

/** نمای امن سفارش برای مشتری */
export async function buildTrackedOrder(order: OrderRow): Promise<TrackedOrder> {
  const [items, events, paymentEnabled] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, order.id)),
    db
      .select({ type: orderEvents.type, meta: orderEvents.meta, createdAt: orderEvents.createdAt })
      .from(orderEvents)
      .where(eq(orderEvents.orderId, order.id))
      .orderBy(asc(orderEvents.createdAt)),
    onlinePaymentEnabled(),
  ]);

  /* ---------------- زمان ورود به هر وضعیت، از روی رویدادها ---------------- */
  const enteredAt = new Map<OrderStatus, Date>([["NEW", order.createdAt]]);
  for (const event of events) {
    let to: OrderStatus | undefined;
    if (event.type === "STATUS_CHANGED") {
      const meta = event.meta as { to?: OrderStatus } | null;
      to = meta?.to;
    } else if (event.type === "QUOTE_SENT") {
      to = "QUOTED";
    }
    if (to && !enteredAt.has(to)) enteredAt.set(to, event.createdAt);
  }
  if (order.quotedAt && !enteredAt.has("QUOTED")) enteredAt.set("QUOTED", order.quotedAt);
  if (order.confirmedAt && !enteredAt.has("CONFIRMED")) enteredAt.set("CONFIRMED", order.confirmedAt);
  if (order.completedAt && !enteredAt.has("COMPLETED")) enteredAt.set("COMPLETED", order.completedAt);

  const closed = order.status === "CANCELLED" || order.status === "REJECTED";
  const currentIndex = STAGES.findIndex((s) => s.statuses.includes(order.status));

  const stages: TrackStage[] = STAGES.map((stage, index) => {
    const times = stage.statuses.map((s) => enteredAt.get(s)).filter((d): d is Date => Boolean(d));
    const at = times.length ? new Date(Math.min(...times.map((t) => t.getTime()))) : null;

    let state: TrackStage["state"];
    if (closed) state = at ? "done" : "upcoming";
    else if (index < currentIndex) state = "done";
    else if (index === currentIndex) state = order.status === "COMPLETED" ? "done" : "current";
    else state = "upcoming";

    return { key: stage.key, label: stage.label, description: stage.description, state, at: at?.toISOString() ?? null };
  });

  /* ------------------------------ قیمت‌ها ------------------------------ */
  const quoted = ["QUOTED", "AWAITING_CUSTOMER", "CONFIRMED", "IN_PROGRESS", "SHIPPED", "COMPLETED"].includes(order.status);
  const now = new Date();
  const quoteExpired = Boolean(
    order.quoteValidUntil && order.quoteValidUntil.getTime() < now.getTime() && PAYABLE_STATUSES.includes(order.status),
  );

  const status = ORDER_STATUS[order.status];
  const canPay = paymentEnabled && isPayable(order, now);
  // پرونده‌ای که هنوز به درگاه نرفته «بدون پرداخت آنلاین» است؛ برای مشتری‌ای که
  // دکمهٔ پرداخت را می‌بیند، درست‌تر «پرداخت‌نشده» است
  const payment = PAYMENT_STATUS[canPay && order.paymentStatus === "NOT_APPLICABLE" ? "UNPAID" : order.paymentStatus];

  return {
    number: order.number,
    typeLabel: ORDER_TYPE[order.type].label,
    statusLabel: status.label,
    statusDescription: status.description ?? "",
    statusTone: status.tone,
    closed,
    createdAt: order.createdAt.toISOString(),
    quoteValidUntil: order.quoteValidUntil?.toISOString() ?? null,
    quoteExpired,
    items: items.map((item) => {
      const unitPrice = item.quotedUnitPrice ?? item.unitPrice;
      return {
        name: item.productName,
        sku: item.productSku,
        slug: item.productSlug,
        imageUrl: item.imageUrl,
        quantity: item.quantity,
        unit: item.unit,
        unitPrice: unitPrice ?? null,
        lineTotal: unitPrice != null ? (item.lineTotal ?? unitPrice * item.quantity) : null,
      };
    }),
    totals:
      quoted || order.total > 0
        ? {
            subtotal: order.subtotal,
            discount: order.discount,
            tax: order.tax,
            shipping: order.shipping,
            total: order.total,
          }
        : null,
    paymentLabel: payment.label,
    paymentTone: payment.tone,
    paid: order.paymentStatus === "PAID",
    canPay,
    stages,
  };
}
