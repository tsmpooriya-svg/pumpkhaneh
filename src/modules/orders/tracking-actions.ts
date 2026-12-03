"use server";

/**
 * =============================================================================
 *  پیگیری سفارش و پرداخت پیش‌فاکتور — عملیات سمت سرور
 * =============================================================================
 */

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { siteConfig } from "@/config/site";
import { db } from "@/db";
import { orderEvents, orders, payments } from "@/db/schema";
import { getClientIp } from "@/lib/auth";
import { requestPayment } from "@/lib/payments/zarinpal";
import { RATE_LIMITS, rateLimit, secondsUntilAllowed } from "@/lib/rate-limit";
import { toFaDigits } from "@/lib/utils";

import { buildTrackedOrder, findOrderForCustomer, isPayable, onlinePaymentEnabled } from "./lookup";
import type { TrackedOrder } from "./tracking-types";

export type TrackState = {
  status: "idle" | "found" | "error";
  message?: string;
  order?: TrackedOrder;
  values?: { number: string; phone: string };
};

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim().slice(0, 64) : "";
}

function waitMessage(seconds: number): string {
  return `تلاش‌های ناموفق زیاد شد. لطفاً ${toFaDigits(Math.ceil(seconds / 60))} دقیقهٔ دیگه دوباره امتحان کنید یا با ما تماس بگیرید.`;
}

export async function trackOrder(_prev: TrackState, formData: FormData): Promise<TrackState> {
  const number = text(formData, "number");
  const phone = text(formData, "phone");
  const values = { number, phone };

  if (!number || !phone) {
    return { status: "error", message: "شمارهٔ پرونده و شمارهٔ تماس هر دو لازم‌اند.", values };
  }

  const ip = getClientIp(await headers()) ?? "unknown";
  const key = `track:miss:${ip}`;
  const wait = secondsUntilAllowed(key, RATE_LIMITS.trackMiss);
  if (wait > 0) return { status: "error", message: waitMessage(wait), values };

  try {
    const order = await findOrderForCustomer(number, phone);
    if (!order) {
      rateLimit(key, RATE_LIMITS.trackMiss);
      return {
        status: "error",
        message:
          "پرونده‌ای با این شماره و این تلفن پیدا نشد. شمارهٔ پرونده رو از پیامک یا صفحهٔ ثبت درخواست چک کنید و همون شماره‌ای رو بزنید که موقع ثبت وارد کردید.",
        values,
      };
    }
    return { status: "found", order: await buildTrackedOrder(order), values };
  } catch (error) {
    console.error("[track] lookup failed:", error);
    return { status: "error", message: "الان نتونستیم پرونده رو بخونیم. چند لحظهٔ دیگه دوباره امتحان کنید.", values };
  }
}

/**
 * رفتن به درگاه برای پرداخت پیش‌فاکتور.
 *
 * مبلغ همیشه از پایگاه داده خوانده می‌شود، نه از فرم. پیش از ساختن تراکنش،
 * همان شرط‌های صفحهٔ پیگیری دوباره سنجیده می‌شوند — دکمه ممکن است از یک
 * صفحهٔ قدیمی زده شده باشد که دیگر معتبر نیست.
 */
export async function startPayment(formData: FormData): Promise<void> {
  const number = text(formData, "number");
  const phone = text(formData, "phone");

  const ip = getClientIp(await headers()) ?? "unknown";
  if (!rateLimit(`payment:${ip}`, RATE_LIMITS.payment).success) {
    redirect("/payment/result?state=busy");
  }

  if (!(await onlinePaymentEnabled())) redirect("/payment/result?state=disabled");

  const order = await findOrderForCustomer(number, phone);
  if (!order || !isPayable(order)) redirect("/payment/result?state=unavailable");

  const [payment] = await db
    .insert(payments)
    .values({ orderId: order.id, gateway: "zarinpal", amount: order.total, status: "PENDING" })
    .returning({ id: payments.id });

  const result = await requestPayment({
    amount: order.total,
    description: `پرداخت پیش‌فاکتور ${order.number} — ${siteConfig.name}`,
    callbackUrl: `${siteConfig.url}/api/payment/callback?pid=${payment!.id}`,
    mobile: /^09\d{9}$/.test(order.contactPhone) ? order.contactPhone : undefined,
  });

  if (!result.ok) {
    await db
      .update(payments)
      .set({ status: "FAILED", raw: { stage: "request", error: result.error } })
      .where(eq(payments.id, payment!.id));
    redirect(`/payment/result?pid=${payment!.id}`);
  }

  await db.transaction(async (tx) => {
    await tx.update(payments).set({ authority: result.authority }).where(eq(payments.id, payment!.id));
    await tx
      .update(orders)
      .set({ paymentStatus: "PENDING", updatedAt: new Date() })
      .where(eq(orders.id, order.id));
    await tx.insert(orderEvents).values({
      orderId: order.id,
      type: "PAYMENT",
      message: "مشتری برای پرداخت آنلاین به درگاه زرین‌پال رفت.",
      meta: { paymentId: payment!.id, amount: order.total },
    });
  });

  redirect(result.redirectUrl);
}
