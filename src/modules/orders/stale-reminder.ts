/**
 * یادآور پیامکی برای استعلام/سفارشی که بی‌پاسخ مانده.
 *
 * پنل پرونده‌ای را که بیش از ORDER_STALE_HOURS «جدید» مانده قرمز می‌کند، ولی
 * فقط برای کسی که پنل را باز کند. مشتری‌ای که یک روز جواب نگرفته معمولاً از
 * جای دیگری می‌خرد؛ این ماژول همان پرونده‌ها را با پیامک به یاد تیم می‌آورد.
 *
 * قاعده‌ها:
 *  - هر پرونده فقط یک بار یادآوری می‌شود. نشانه‌اش یک ردیف `remind` در
 *    activity_logs است — بدون ستون یا migration تازه، و در پنل › لاگ‌ها دیده می‌شود.
 *  - فقط پرونده‌های هفت روز اخیر: پرونده‌ای که یک هفته مانده یادآور نمی‌خواهد،
 *    تصمیم می‌خواهد، و نباید با راه‌اندازی این کار سیل پیامک قدیمی راه بیفتد.
 *  - در هر اجرا حداکثر MAX_PER_RUN پیامک، قدیمی‌ترین اول.
 *  - فقط در ساعت‌های بیداری تهران (پیش‌فرض ۸ تا ۲۲، با STALE_REMINDER_HOURS
 *    عوض می‌شود). پرونده‌ای که شب بی‌پاسخ شد، صبح یادآوری می‌شود.
 *  - اگر پیامک تنظیم نشده باشد، هیچ کاری نمی‌کند.
 */
import "server-only";

import { and, asc, count, eq, gte, lt, notExists, sql } from "drizzle-orm";

import { db } from "@/db";
import { activityLogs, orderItems, orders } from "@/db/schema";
import { ORDER_STALE_HOURS } from "@/lib/constants";
import { notifyStaff, smsConfigured, staleOrderMessage } from "@/lib/notify";

const MAX_PER_RUN = 5;
const LOOKBACK_DAYS = 7;
const REMIND_ACTION = "remind";
const HOUR_MS = 60 * 60 * 1000;

export type StaleReminderResult =
  | { status: "disabled" }
  | { status: "quiet_hours"; tehranHour: number; window: [number, number] }
  | { status: "ok"; pending: number; reminded: string[]; failed: string[] };

/** «8-22» → [8, 22]؛ مقدار نامعتبر یعنی پیش‌فرض */
export function parseReminderWindow(raw: string | undefined): [number, number] {
  const match = /^\s*(\d{1,2})\s*-\s*(\d{1,2})\s*$/.exec(raw ?? "");
  if (!match) return [8, 22];
  const start = Number(match[1]);
  const end = Number(match[2]);
  if (start > 23 || end > 24 || start >= end) return [8, 22];
  return [start, end];
}

export function tehranHour(now: Date): number {
  const hour = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Tehran",
    hour: "numeric",
    hourCycle: "h23",
  }).format(now);
  return Number(hour);
}

export async function remindStaleOrders(now = new Date()): Promise<StaleReminderResult> {
  if (!smsConfigured()) return { status: "disabled" };

  const window = parseReminderWindow(process.env.STALE_REMINDER_HOURS);
  const hour = tehranHour(now);
  if (hour < window[0] || hour >= window[1]) {
    return { status: "quiet_hours", tehranHour: hour, window };
  }

  const staleBefore = new Date(now.getTime() - ORDER_STALE_HOURS * HOUR_MS);
  const notOlderThan = new Date(now.getTime() - LOOKBACK_DAYS * 24 * HOUR_MS);

  const alreadyReminded = db
    .select({ one: sql`1` })
    .from(activityLogs)
    .where(
      and(
        eq(activityLogs.entity, "order"),
        eq(activityLogs.action, REMIND_ACTION),
        eq(activityLogs.entityId, sql`${orders.id}::text`),
      ),
    );

  const candidates = await db
    .select({
      id: orders.id,
      number: orders.number,
      type: orders.type,
      contactName: orders.contactName,
      contactPhone: orders.contactPhone,
      createdAt: orders.createdAt,
    })
    .from(orders)
    .where(
      and(
        eq(orders.status, "NEW"),
        lt(orders.createdAt, staleBefore),
        gte(orders.createdAt, notOlderThan),
        notExists(alreadyReminded),
      ),
    )
    .orderBy(asc(orders.createdAt));

  const batch = candidates.slice(0, MAX_PER_RUN);
  const reminded: string[] = [];
  const failed: string[] = [];

  for (const order of batch) {
    const [items] = await db
      .select({ total: count() })
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id));
    const waitedHours = Math.floor((now.getTime() - order.createdAt.getTime()) / HOUR_MS);

    const result = await notifyStaff(
      staleOrderMessage({
        type: order.type,
        number: order.number,
        contactName: order.contactName,
        contactPhone: order.contactPhone,
        itemCount: items?.total ?? 0,
        waitedHours,
      }),
    );

    // فقط ارسالِ پذیرفته‌شده ثبت می‌شود تا شکستِ گذرا در اجرای بعد دوباره امتحان شود
    if (!result.ok) {
      failed.push(order.number);
      continue;
    }
    await db.insert(activityLogs).values({
      action: REMIND_ACTION,
      entity: "order",
      entityId: order.id,
      summary: `یادآور پیامکی: پروندهٔ ${order.number} ${waitedHours} ساعت بی‌پاسخ مانده بود.`,
      meta: { waitedHours, method: result.method ?? null },
    });
    reminded.push(order.number);
  }

  return { status: "ok", pending: candidates.length, reminded, failed };
}
