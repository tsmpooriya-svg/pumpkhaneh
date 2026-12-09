import { createHash, timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";

import { remindStaleOrders } from "@/modules/orders/stale-reminder";

/**
 * یادآور پیامکی پرونده‌های بی‌پاسخ — برای زمان‌بند (هر ساعت یک بار کافی است).
 *
 *     curl -X POST -H "Authorization: Bearer $CRON_SECRET" https://<دامنه>/api/cron/stale-orders
 *
 * زمان‌بندها: `deploy/nirooxen-stale-orders.timer` روی سرور اوبونتو، یا
 * `netlify/functions/stale-orders.mts` روی Netlify. هر دو همین نشانی را صدا می‌زنند.
 *
 * بی CRON_SECRET این مسیر ۴۰۴ است: نشانی‌ای که پیامک می‌فرستد نباید بی‌قفل باز
 * بماند. پاسخ فقط شمارهٔ پرونده‌ها را دارد، نه نام و تلفن مشتری.
 */

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" } as const;

const digest = (value: string) => createHash("sha256").update(value).digest();

function authorized(request: Request, secret: string): boolean {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  // مقایسهٔ زمان‌ثابت روی هش‌ها تا طول رمز هم از زمان پاسخ لو نرود
  return token.length > 0 && timingSafeEqual(digest(token), digest(secret));
}

export async function POST(request: Request): Promise<Response> {
  const secret = (process.env.CRON_SECRET ?? "").trim();
  if (!secret) return NextResponse.json({ error: "not_found" }, { status: 404, headers: NO_STORE });
  if (!authorized(request, secret)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: NO_STORE });
  }

  try {
    const result = await remindStaleOrders();
    return NextResponse.json(result, { headers: NO_STORE });
  } catch (error) {
    console.error("[cron/stale-orders] یادآور اجرا نشد:", error);
    return NextResponse.json({ error: "failed" }, { status: 500, headers: NO_STORE });
  }
}
