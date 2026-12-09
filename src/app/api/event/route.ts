import { headers } from "next/headers";
import { NextResponse } from "next/server";

import { getClientIp } from "@/lib/auth";
import { BODY_LIMITS, BodyTooLargeError, readTextWithLimit } from "@/lib/http/body-limit";
import { parseSiteEvent, recordEvent } from "@/lib/page-views";
import { RATE_LIMITS, rateLimit } from "@/lib/rate-limit";

/**
 * ثبت یک رویداد قیف فروش (افزودن به سبد استعلام، زدن روی تلفن/واتس‌اپ).
 *
 * همان قاعدهٔ /api/view: پاسخ همیشه ۲۰۴ است، چه ثبت شود چه نه، تا یک اسکریپت
 * از پاسخ نفهمد چه چیزی شمرده می‌شود.
 */
type EventBody = { name?: unknown; detail?: unknown; path?: unknown };

export async function POST(request: Request) {
  const headerList = await headers();
  const ip = getClientIp(headerList);

  if (!rateLimit(`event:${ip ?? "unknown"}`, RATE_LIMITS.event).success) {
    return new NextResponse(null, { status: 204 });
  }

  let body: EventBody = {};
  try {
    const text = await readTextWithLimit(request, BODY_LIMITS.event);
    const parsed: unknown = text ? JSON.parse(text) : null;
    if (parsed && typeof parsed === "object") body = parsed;
  } catch (error) {
    if (error instanceof BodyTooLargeError) return new NextResponse(null, { status: 204 });
  }

  const event = parseSiteEvent(body.name, body.detail);
  if (event && typeof body.path === "string") {
    await recordEvent({ event, path: body.path, ip, userAgent: headerList.get("user-agent") });
  }

  return new NextResponse(null, { status: 204 });
}
