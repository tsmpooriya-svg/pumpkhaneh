import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { supportTicketCustomerPresence, supportTicketPresence, supportTickets } from "@/db/schema";
import { AuthError, requirePermission } from "@/lib/auth";
import { getCurrentCustomer } from "@/modules/account/session";
import { getTicketPresence } from "@/modules/support/queries";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const NO_STORE = {
  "Cache-Control": "private, no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
} as const;

type RouteContext = { params: Promise<{ key: string }> };
type PresenceActor =
  | { kind: "customer"; id: string; ticketId: string }
  | { kind: "staff"; id: string; ticketId: string };

function ticketIdFromKey(rawKey: string): string | null {
  const key = decodeURIComponent(rawKey);
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(key) ? key : null;
}

async function resolveActor(request: Request, rawKey: string): Promise<PresenceActor | Response> {
  const side = new URL(request.url).searchParams.get("side");
  const key = decodeURIComponent(rawKey);

  if (side === "customer") {
    const customer = await getCurrentCustomer();
    if (!customer) return NextResponse.json({ error: "نشست مشتری معتبر نیست." }, { status: 401, headers: NO_STORE });

    const [ticket] = await db
      .select({ id: supportTickets.id })
      .from(supportTickets)
      .where(and(eq(supportTickets.customerId, customer.id), eq(supportTickets.number, key)))
      .limit(1);
    if (!ticket) return NextResponse.json({ error: "این تیکت پیدا نشد." }, { status: 404, headers: NO_STORE });
    return { kind: "customer", id: customer.id, ticketId: ticket.id };
  }

  if (side !== "staff") {
    return NextResponse.json({ error: "نوع حضور نامعتبر است." }, { status: 400, headers: NO_STORE });
  }

  const user = await requirePermission("messages");
  const ticketId = ticketIdFromKey(rawKey);
  if (!ticketId) return NextResponse.json({ error: "این تیکت پیدا نشد." }, { status: 404, headers: NO_STORE });

  const [ticket] = await db
    .select({ id: supportTickets.id })
    .from(supportTickets)
    .where(eq(supportTickets.id, ticketId))
    .limit(1);
  if (!ticket) return NextResponse.json({ error: "این تیکت پیدا نشد." }, { status: 404, headers: NO_STORE });
  return { kind: "staff", id: user.id, ticketId: ticket.id };
}

function isResponse(value: PresenceActor | Response): value is Response {
  return value instanceof Response;
}

export async function GET(request: Request, { params }: RouteContext): Promise<Response> {
  try {
    const actor = await resolveActor(request, (await params).key);
    if (isResponse(actor)) return actor;

    return NextResponse.json(await getTicketPresence(actor.ticketId), { headers: NO_STORE });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: 403, headers: NO_STORE });
    }
    console.error("[tickets/presence] خواندن حضور ناموفق بود:", error);
    return NextResponse.json({ error: "خواندن وضعیت آنلاین ناموفق بود." }, { status: 500, headers: NO_STORE });
  }
}

export async function POST(request: Request, { params }: RouteContext): Promise<Response> {
  try {
    const actor = await resolveActor(request, (await params).key);
    if (isResponse(actor)) return actor;

    const payload = (await request.json().catch(() => null)) as { typing?: unknown } | null;
    const isTyping = payload?.typing === true;
    const now = new Date();

    if (actor.kind === "staff") {
      await db
        .insert(supportTicketPresence)
        .values({ ticketId: actor.ticketId, userId: actor.id, lastSeenAt: now, isTyping })
        .onConflictDoUpdate({
          target: [supportTicketPresence.ticketId, supportTicketPresence.userId],
          set: { lastSeenAt: now, isTyping },
        });
    } else {
      await db
        .insert(supportTicketCustomerPresence)
        .values({ ticketId: actor.ticketId, customerId: actor.id, lastSeenAt: now, isTyping })
        .onConflictDoUpdate({
          target: [supportTicketCustomerPresence.ticketId, supportTicketCustomerPresence.customerId],
          set: { lastSeenAt: now, isTyping },
        });
    }

    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: 403, headers: NO_STORE });
    }
    console.error("[tickets/presence] ثبت حضور ناموفق بود:", error);
    return NextResponse.json({ error: "ثبت حضور ناموفق بود." }, { status: 500, headers: NO_STORE });
  }
}

export async function DELETE(request: Request, { params }: RouteContext): Promise<Response> {
  try {
    const actor = await resolveActor(request, (await params).key);
    if (isResponse(actor)) return actor;

    if (actor.kind === "staff") {
      await db
        .delete(supportTicketPresence)
        .where(and(eq(supportTicketPresence.ticketId, actor.ticketId), eq(supportTicketPresence.userId, actor.id)));
    } else {
      await db
        .delete(supportTicketCustomerPresence)
        .where(and(eq(supportTicketCustomerPresence.ticketId, actor.ticketId), eq(supportTicketCustomerPresence.customerId, actor.id)));
    }

    return new Response(null, { status: 204, headers: NO_STORE });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: 403, headers: NO_STORE });
    }
    console.error("[tickets/presence] حذف حضور ناموفق بود:", error);
    return NextResponse.json({ error: "حذف حضور ناموفق بود." }, { status: 500, headers: NO_STORE });
  }
}
