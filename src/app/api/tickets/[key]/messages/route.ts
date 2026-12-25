import { NextResponse } from "next/server";

import { AuthError, requirePermission } from "@/lib/auth";
import { getCurrentCustomer } from "@/modules/account/session";
import { getCustomerTicket, getTicket } from "@/modules/support/queries";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const NO_STORE = {
  "Cache-Control": "private, no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
} as const;

type RouteContext = { params: Promise<{ key: string }> };

/**
 * همگام‌سازی گفت‌وگوی تیکت.
 *
 * این مسیر فقط با نشست معتبر داده می‌دهد و شناسهٔ تیکت را برای مشتری از روی
 * شمارهٔ تیکت و حساب خودش بررسی می‌کند؛ بنابراین polling سمت کلاینت راهی برای
 * دیدن گفت‌وگوی مشتری دیگری ایجاد نمی‌کند.
 */
export async function GET(request: Request, { params }: RouteContext): Promise<Response> {
  const side = new URL(request.url).searchParams.get("side");
  const { key: rawKey } = await params;
  const key = decodeURIComponent(rawKey);

  try {
    if (side === "customer") {
      const customer = await getCurrentCustomer();
      if (!customer) return NextResponse.json({ error: "نشست مشتری معتبر نیست." }, { status: 401, headers: NO_STORE });

      const ticket = await getCustomerTicket(customer.id, key);
      if (!ticket) return NextResponse.json({ error: "این تیکت پیدا نشد." }, { status: 404, headers: NO_STORE });

      return NextResponse.json(
        {
          ticket: {
            status: ticket.status,
            satisfactionRating: ticket.satisfactionRating,
          },
          presence: ticket.presence,
          messages: ticket.messages,
        },
        { headers: NO_STORE },
      );
    }

    if (side === "staff") {
      await requirePermission("messages");
      const ticket = await getTicket(key);
      if (!ticket) return NextResponse.json({ error: "این تیکت پیدا نشد." }, { status: 404, headers: NO_STORE });

      return NextResponse.json(
        {
          ticket: {
            status: ticket.status,
            satisfactionRating: ticket.satisfactionRating,
          },
          presence: ticket.presence,
          messages: ticket.messages,
        },
        { headers: NO_STORE },
      );
    }

    return NextResponse.json({ error: "نوع گفت‌وگو نامعتبر است." }, { status: 400, headers: NO_STORE });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: 403, headers: NO_STORE });
    }
    console.error("[tickets/messages] همگام‌سازی تیکت ناموفق بود:", error);
    return NextResponse.json({ error: "همگام‌سازی گفت‌وگو ناموفق بود." }, { status: 500, headers: NO_STORE });
  }
}
