/**
 * زمان‌بند Netlify برای یادآور پیامکی پرونده‌های بی‌پاسخ.
 *
 * هر ساعت همان مسیری را صدا می‌زند که سرور اوبونتو با
 * `deploy/nirooxen-stale-orders.timer` صدا می‌زند؛ منطق فقط در
 * `src/modules/orders/stale-reminder.ts` است. تا CRON_SECRET در تنظیمات
 * Netlify گذاشته نشود، کاری نمی‌کند. Netlify زمان‌بندی را فقط روی
 * استقرار منتشرشده اجرا می‌کند، نه روی پیش‌نمایش‌ها.
 */
export default async function staleOrders(): Promise<Response> {
  const base = (process.env.URL ?? "").replace(/\/$/, "");
  const secret = (process.env.CRON_SECRET ?? "").trim();
  if (!base || !secret) return new Response("skipped: URL or CRON_SECRET missing");

  const response = await fetch(`${base}/api/cron/stale-orders`, {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}` },
    signal: AbortSignal.timeout(25_000),
  });
  const body = await response.text();
  if (!response.ok) console.error(`[stale-orders] ${response.status}: ${body.slice(0, 300)}`);
  return new Response(body, { status: response.status });
}

export const config = { schedule: "@hourly" };
