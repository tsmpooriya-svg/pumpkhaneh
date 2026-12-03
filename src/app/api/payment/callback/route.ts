/**
 * بازگشت از درگاه زرین‌پال.
 *
 * زرین‌پال مشتری را با `?Authority=…&Status=OK|NOK` به اینجا برمی‌گرداند. «OK»
 * فقط ادعای مرورگر است؛ تا verify با مبلغِ ذخیره‌شده در پایگاه داده تأیید
 * نکند، هیچ پرداختی ثبت نمی‌شود.
 *
 * دوباره باز شدن همین نشانی (دکمهٔ بازگشت مرورگر، تازه‌سازی) بی‌خطر است:
 * به‌روزرسانی فقط روی تراکنشی اعمال می‌شود که هنوز PENDING است.
 */
import { and, eq } from "drizzle-orm";
import { NextResponse, after, type NextRequest } from "next/server";

import { siteConfig } from "@/config/site";
import { db } from "@/db";
import { orderEvents, orders, payments } from "@/db/schema";
import { notifyStaff, paymentMessage } from "@/lib/notify";
import { verifyPayment } from "@/lib/payments/zarinpal";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function result(pid: string | null, state?: string) {
  const url = new URL("/payment/result", siteConfig.url);
  if (pid) url.searchParams.set("pid", pid);
  if (state) url.searchParams.set("state", state);
  return NextResponse.redirect(url, 303);
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const pid = params.get("pid");
  const authority = params.get("Authority");
  const status = params.get("Status");

  if (!pid || !UUID.test(pid) || !authority) return result(null, "unavailable");

  const [payment] = await db
    .select()
    .from(payments)
    .where(and(eq(payments.id, pid), eq(payments.authority, authority)))
    .limit(1);

  if (!payment) return result(null, "unavailable");
  if (payment.status !== "PENDING") return result(pid);

  /* ----------------------- انصراف یا شکست در درگاه ----------------------- */
  if (status !== "OK") {
    await markFailed(payment.id, payment.orderId, { stage: "gateway", status });
    return result(pid);
  }

  /* ------------------------------- تأیید ------------------------------- */
  const verified = await verifyPayment({ amount: payment.amount, authority });

  if (!verified.ok) {
    await markFailed(payment.id, payment.orderId, { stage: "verify", error: verified.error, reply: verified.raw });
    return result(pid);
  }

  const now = new Date();
  const order = await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(payments)
      .set({ status: "PAID", refId: verified.refId, cardPan: verified.cardPan, raw: verified.raw, paidAt: now })
      .where(and(eq(payments.id, payment.id), eq(payments.status, "PENDING")))
      .returning({ id: payments.id });

    // بازگشت هم‌زمان دوم: کار را تراکنش اول انجام داده
    if (!updated) return null;

    const [current] = await tx.select().from(orders).where(eq(orders.id, payment.orderId)).limit(1);
    if (!current) return null;

    /*
      پرداخت پیش‌فاکتور یعنی مشتری آن را پذیرفته؛ پرونده‌ای که هنوز در مرحلهٔ
      پیش‌فاکتور است خودبه‌خود «تأیید شده» می‌شود تا کارشناس سراغ آماده‌سازی برود.
    */
    const confirm = current.status === "QUOTED" || current.status === "AWAITING_CUSTOMER";

    await tx
      .update(orders)
      .set({
        paymentStatus: "PAID",
        paymentMethod: "zarinpal",
        paidAt: now,
        updatedAt: now,
        ...(confirm ? { status: "CONFIRMED" as const, confirmedAt: now } : {}),
      })
      .where(eq(orders.id, current.id));

    await tx.insert(orderEvents).values({
      orderId: current.id,
      type: "PAYMENT",
      message: `پرداخت آنلاین ${payment.amount.toLocaleString("en-US")} تومان موفق بود. کد پیگیری زرین‌پال: ${verified.refId}`,
      meta: { paymentId: payment.id, refId: verified.refId, amount: payment.amount },
    });

    if (confirm) {
      await tx.insert(orderEvents).values({
        orderId: current.id,
        type: "STATUS_CHANGED",
        message: "وضعیت پس از پرداخت آنلاین خودکار به «تأیید شده» تغییر کرد.",
        meta: { from: current.status, to: "CONFIRMED" },
      });
    }

    return current;
  });

  if (order) {
    after(() =>
      notifyStaff(
        paymentMessage({
          number: order.number,
          contactName: order.contactName,
          contactPhone: order.contactPhone,
          amount: payment.amount,
        }),
      ).catch((error) => console.error("[payment] notify failed:", error)),
    );
  }

  return result(pid);
}

async function markFailed(paymentId: string, orderId: string, raw: Record<string, unknown>) {
  await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(payments)
      .set({ status: "FAILED", raw })
      .where(and(eq(payments.id, paymentId), eq(payments.status, "PENDING")))
      .returning({ id: payments.id });
    if (!updated) return;
    // پرونده‌ای که پیش‌تر پرداخت شده دست نمی‌خورد
    await tx
      .update(orders)
      .set({ paymentStatus: "FAILED", updatedAt: new Date() })
      .where(and(eq(orders.id, orderId), eq(orders.paymentStatus, "PENDING")));
  });
}
