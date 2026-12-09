"use server";

/**
 * =============================================================================
 *  تیکت پشتیبانی — Server Actions
 * =============================================================================
 *  مشتری از «حساب من» تیکت باز می‌کند و جواب می‌دهد؛ کارشناس از پنل جواب
 *  می‌دهد و وضعیت را عوض می‌کند. وضعیت خودکار جلو می‌رود: پیام مشتری ← OPEN،
 *  جواب کارشناس ← ANSWERED. تیکت بسته با پیام تازهٔ مشتری دوباره باز می‌شود.
 * =============================================================================
 */

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";

import { db } from "@/db";
import {
  counters,
  orders,
  supportTicketMessages,
  supportTickets,
  ticketCategoryEnum,
  type TicketStatus,
} from "@/db/schema";
import { logActivity } from "@/lib/activity";
import { AuthError, requireWritePermission } from "@/lib/auth";
import { newTicketMessage, notifyStaff } from "@/lib/notify";
import { RATE_LIMITS, rateLimit } from "@/lib/rate-limit";
import { toFaDigits } from "@/lib/utils";
import { toFieldErrors, type FieldErrors } from "@/lib/validation";
import { requireCustomer } from "@/modules/account/session";

import { STAFF_TICKET_STATUS, TICKET_BODY_MAX, TICKET_SUBJECT_MAX } from "./copy";

export type TicketFormState = {
  status: "idle" | "success" | "error";
  message?: string;
  errors?: FieldErrors;
};

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

const bodySchema = z
  .string({ error: "متن پیام رو بنویسید." })
  .trim()
  .min(5, "متن پیام خیلی کوتاهه.")
  .max(TICKET_BODY_MAX, `پیام حداکثر ${toFaDigits(TICKET_BODY_MAX)} حرف می‌تونه باشه.`);

const newTicketSchema = z.object({
  subject: z
    .string({ error: "موضوع رو بنویسید." })
    .trim()
    .min(3, "موضوع رو کمی کامل‌تر بنویسید.")
    .max(TICKET_SUBJECT_MAX, `موضوع حداکثر ${toFaDigits(TICKET_SUBJECT_MAX)} حرفه.`),
  category: z.enum(ticketCategoryEnum.enumValues, { error: "یه دسته انتخاب کنید." }),
  orderNumber: z.string().trim().max(32).optional(),
  body: bodySchema,
});

/** شمارهٔ خوانا: TK-1405-0007 */
async function nextTicketNumber(tx: Tx): Promise<string> {
  const [row] = await tx
    .insert(counters)
    .values({ key: "ticket", value: 1 })
    .onConflictDoUpdate({ target: counters.key, set: { value: sql`${counters.value} + 1` } })
    .returning();
  const year = new Intl.DateTimeFormat("en-US-u-ca-persian", { year: "numeric", timeZone: "Asia/Tehran" })
    .format(new Date())
    .replace(/\D/g, "");
  return `TK-${year}-${String(row!.value).padStart(4, "0")}`;
}

function limited(key: string, preset: { limit: number; windowMs: number }): string | null {
  const result = rateLimit(key, preset);
  if (result.success) return null;
  return `چند دقیقه دیگه دوباره امتحان کنید (حدود ${toFaDigits(Math.max(1, Math.ceil(result.retryAfterSeconds / 60)))} دقیقه).`;
}

/* -------------------------------------------------------------------------- */
/*  مشتری                                                                       */
/* -------------------------------------------------------------------------- */

export async function createTicket(_prev: TicketFormState, formData: FormData): Promise<TicketFormState> {
  const customer = await requireCustomer();

  const parsed = newTicketSchema.safeParse({
    subject: formData.get("subject") ?? "",
    category: formData.get("category") ?? "",
    orderNumber: formData.get("orderNumber") || undefined,
    body: formData.get("body") ?? "",
  });
  if (!parsed.success) return { status: "error", errors: toFieldErrors(parsed.error) };

  const blocked = limited(`ticket:${customer.id}`, RATE_LIMITS.ticket);
  if (blocked) return { status: "error", message: blocked };

  // فقط سفارش خود همین مشتری قابل وصل شدن است
  let orderId: string | null = null;
  if (parsed.data.orderNumber) {
    const [order] = await db
      .select({ id: orders.id })
      .from(orders)
      .where(and(eq(orders.number, parsed.data.orderNumber), eq(orders.customerId, customer.id)))
      .limit(1);
    orderId = order?.id ?? null;
  }

  const now = new Date();
  const number = await db.transaction(async (tx) => {
    const ticketNumber = await nextTicketNumber(tx);
    const [ticket] = await tx
      .insert(supportTickets)
      .values({
        number: ticketNumber,
        customerId: customer.id,
        orderId,
        subject: parsed.data.subject,
        category: parsed.data.category,
        status: "OPEN",
        lastMessageAt: now,
        customerReadAt: now,
      })
      .returning({ id: supportTickets.id });
    await tx.insert(supportTicketMessages).values({
      ticketId: ticket!.id,
      author: "CUSTOMER",
      body: parsed.data.body,
      createdAt: now,
    });
    return ticketNumber;
  });

  // مثل سفارش و پیام تماس: پیامک به تیم بعد از پاسخ، و شکستش به مشتری نمی‌رسد.
  // بدون این، تیکت تا وقتی کسی پنل را باز نکند دیده نمی‌شد.
  after(() => notifyStaff(newTicketMessage({ number, name: customer.fullName, phone: customer.phone })));

  revalidatePath("/account/tickets");
  revalidatePath("/admin/tickets");
  redirect(`/account/tickets/${encodeURIComponent(number)}?new=1`);
}

export async function replyAsCustomer(_prev: TicketFormState, formData: FormData): Promise<TicketFormState> {
  const customer = await requireCustomer();
  const number = String(formData.get("number") ?? "");
  const parsed = bodySchema.safeParse(formData.get("body") ?? "");
  if (!parsed.success) return { status: "error", errors: { body: parsed.error.issues[0]?.message ?? "" } };

  const blocked = limited(`ticket-reply:${customer.id}`, RATE_LIMITS.ticketReply);
  if (blocked) return { status: "error", message: blocked };

  const [ticket] = await db
    .select({ id: supportTickets.id })
    .from(supportTickets)
    .where(and(eq(supportTickets.number, number), eq(supportTickets.customerId, customer.id)))
    .limit(1);
  if (!ticket) return { status: "error", message: "این تیکت پیدا نشد." };

  const now = new Date();
  await db.transaction(async (tx) => {
    await tx.insert(supportTicketMessages).values({ ticketId: ticket.id, author: "CUSTOMER", body: parsed.data, createdAt: now });
    await tx
      .update(supportTickets)
      .set({ status: "OPEN", lastMessageAt: now, customerReadAt: now, closedAt: null, updatedAt: now })
      .where(eq(supportTickets.id, ticket.id));
  });

  revalidatePath(`/account/tickets/${encodeURIComponent(number)}`);
  revalidatePath("/admin/tickets");
  return { status: "success", message: "پیامتون رسید." };
}

export async function closeTicketAsCustomer(formData: FormData): Promise<void> {
  const customer = await requireCustomer();
  const number = String(formData.get("number") ?? "");
  const now = new Date();
  await db
    .update(supportTickets)
    .set({ status: "CLOSED", closedAt: now, updatedAt: now })
    .where(and(eq(supportTickets.number, number), eq(supportTickets.customerId, customer.id)));
  revalidatePath(`/account/tickets/${encodeURIComponent(number)}`);
  revalidatePath("/account/tickets");
  revalidatePath("/admin/tickets");
}

/* -------------------------------------------------------------------------- */
/*  پنل                                                                         */
/* -------------------------------------------------------------------------- */

async function staffGuard(fn: () => Promise<TicketFormState>): Promise<TicketFormState> {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof AuthError) return { status: "error", message: error.message };
    console.error("[support]", error);
    return { status: "error", message: "عملیات ناموفق بود. جزئیات در لاگ سرور ثبت شد." };
  }
}

export async function replyAsStaff(_prev: TicketFormState, formData: FormData): Promise<TicketFormState> {
  return staffGuard(async () => {
    const user = await requireWritePermission("messages");
    const ticketId = String(formData.get("ticketId") ?? "");
    const closeAfter = formData.get("close") === "1";
    const parsed = bodySchema.safeParse(formData.get("body") ?? "");
    if (!parsed.success) return { status: "error", errors: { body: parsed.error.issues[0]?.message ?? "" } };

    const now = new Date();
    const status: TicketStatus = closeAfter ? "CLOSED" : "ANSWERED";
    const updated = await db.transaction(async (tx) => {
      const [ticket] = await tx
        .update(supportTickets)
        .set({ status, lastMessageAt: now, staffReadAt: now, closedAt: closeAfter ? now : null, updatedAt: now })
        .where(eq(supportTickets.id, ticketId))
        .returning({ number: supportTickets.number });
      if (!ticket) return null;
      await tx.insert(supportTicketMessages).values({ ticketId, author: "STAFF", userId: user.id, body: parsed.data, createdAt: now });
      return ticket;
    });
    if (!updated) return { status: "error", message: "تیکت پیدا نشد." };

    await logActivity({
      userId: user.id,
      action: "update",
      entity: "ticket",
      entityId: ticketId,
      summary: `جواب به تیکت ${updated.number}${closeAfter ? " و بستن آن" : ""}`,
    });

    revalidatePath("/admin/tickets");
    revalidatePath(`/admin/tickets/${ticketId}`);
    revalidatePath("/account/tickets");
    return { status: "success", message: closeAfter ? "جواب ثبت و تیکت بسته شد." : "جواب ثبت شد." };
  });
}

export async function setTicketStatus(ticketId: string, status: TicketStatus): Promise<TicketFormState> {
  return staffGuard(async () => {
    const user = await requireWritePermission("messages");
    const now = new Date();
    const [ticket] = await db
      .update(supportTickets)
      .set({ status, closedAt: status === "CLOSED" ? now : null, updatedAt: now })
      .where(eq(supportTickets.id, ticketId))
      .returning({ number: supportTickets.number });
    if (!ticket) return { status: "error", message: "تیکت پیدا نشد." };

    await logActivity({
      userId: user.id,
      action: "status_change",
      entity: "ticket",
      entityId: ticketId,
      summary: `وضعیت تیکت ${ticket.number} به «${STAFF_TICKET_STATUS[status].label}» تغییر کرد.`,
    });
    revalidatePath("/admin/tickets");
    revalidatePath(`/admin/tickets/${ticketId}`);
    return { status: "success", message: "وضعیت به‌روزرسانی شد." };
  });
}
