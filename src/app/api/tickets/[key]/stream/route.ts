import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { supportTickets } from "@/db/schema";
import { AuthError, requirePermission } from "@/lib/auth";
import { getCurrentCustomer } from "@/modules/account/session";
import { getTicketPresence, getTicketRealtimeMeta, listMessages } from "@/modules/support/queries";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const NO_STORE = {
  "Cache-Control": "no-cache, no-transform",
  Connection: "keep-alive",
  "X-Accel-Buffering": "no",
} as const;

type RouteContext = { params: Promise<{ key: string }> };

async function resolveTicket(request: Request, rawKey: string): Promise<{ id: string } | Response> {
  const side = new URL(request.url).searchParams.get("side");
  const key = decodeURIComponent(rawKey);

  if (side === "customer") {
    const customer = await getCurrentCustomer();
    if (!customer) return NextResponse.json({ error: "نشست مشتری معتبر نیست." }, { status: 401 });

    const [ticket] = await db
      .select({ id: supportTickets.id })
      .from(supportTickets)
      .where(and(eq(supportTickets.customerId, customer.id), eq(supportTickets.number, key)))
      .limit(1);
    return ticket ?? NextResponse.json({ error: "این تیکت پیدا نشد." }, { status: 404 });
  }

  if (side !== "staff") return NextResponse.json({ error: "نوع گفت‌وگو نامعتبر است." }, { status: 400 });

  await requirePermission("messages");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(key)) {
    return NextResponse.json({ error: "این تیکت پیدا نشد." }, { status: 404 });
  }

  const [ticket] = await db
    .select({ id: supportTickets.id })
    .from(supportTickets)
    .where(eq(supportTickets.id, key))
    .limit(1);
  return ticket ?? NextResponse.json({ error: "این تیکت پیدا نشد." }, { status: 404 });
}

export async function GET(request: Request, { params }: RouteContext): Promise<Response> {
  try {
    const ticket = await resolveTicket(request, (await params).key);
    if (ticket instanceof Response) return ticket;

    const encoder = new TextEncoder();
    let cleanup: (() => void) | undefined;
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        let closed = false;
        let running = false;
        let timer: ReturnType<typeof setInterval> | null = null;
        let lastMessageKey = "";
        let lastPresenceKey = "";
        let lastKeepAlive = Date.now();

        const closeStream = () => {
          if (closed) return;
          closed = true;
          if (timer) clearInterval(timer);
          request.signal.removeEventListener("abort", closeStream);
          try {
            controller.close();
          } catch {
            // مرورگر ممکن است stream را قبل از این callback بسته باشد.
          }
        };
        cleanup = closeStream;
        request.signal.addEventListener("abort", closeStream, { once: true });

        const send = (event: string, payload: unknown) => {
          if (closed) return;
          try {
            controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`));
          } catch {
            closeStream();
          }
        };

        const tick = async () => {
          if (closed || running) return;
          running = true;
          try {
            const [meta, presence] = await Promise.all([
              getTicketRealtimeMeta(ticket.id),
              getTicketPresence(ticket.id),
            ]);
            if (!meta) {
              closeStream();
              return;
            }

            const presenceKey = JSON.stringify(presence);
            if (presenceKey !== lastPresenceKey) {
              lastPresenceKey = presenceKey;
              send("presence", presence);
            }

            const messageKey = `${meta.status}|${meta.satisfactionRating ?? ""}|${meta.lastMessageAt.toISOString()}`;
            if (messageKey !== lastMessageKey) {
              const messages = await listMessages(ticket.id);
              lastMessageKey = messageKey;
              send("messages", {
                ticket: {
                  status: meta.status,
                  satisfactionRating: meta.satisfactionRating,
                },
                messages,
              });
            }

            if (Date.now() - lastKeepAlive > 15_000) {
              if (!closed) controller.enqueue(encoder.encode(": keep-alive\n\n"));
              lastKeepAlive = Date.now();
            }
          } catch (error) {
            if (!closed) console.warn("[tickets/stream] به‌روزرسانی stream ناموفق بود:", error);
          } finally {
            running = false;
          }
        };

        timer = setInterval(() => void tick(), 250);
        void tick();
      },
      cancel() {
        cleanup?.();
      },
    });

    return new Response(stream, {
      headers: {
        ...NO_STORE,
        "Content-Type": "text/event-stream; charset=utf-8",
      },
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: 403, headers: NO_STORE });
    }
    console.error("[tickets/stream] اتصال زندهٔ تیکت ناموفق بود:", error);
    return NextResponse.json({ error: "اتصال زندهٔ تیکت ناموفق بود." }, { status: 500, headers: NO_STORE });
  }
}
