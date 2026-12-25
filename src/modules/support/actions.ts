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

import { and, eq, gt, inArray, isNull, or, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";

import { db } from "@/db";
import {
  counters,
  customers,
  orders,
  supportTicketAttachments,
  supportTicketMessages,
  supportTicketUploads,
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
import { ownedBy } from "@/modules/account/queries";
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
  .max(TICKET_BODY_MAX, `پیام حداکثر ${toFaDigits(TICKET_BODY_MAX)} حرف می‌تونه باشه.`);

const newTicketSchema = z.object({
  subject: z
    .string({ error: "موضوع رو بنویسید." })
    .trim()
    .min(3, "موضوع رو کمی کامل‌تر بنویسید.")
    .max(TICKET_SUBJECT_MAX, `موضوع حداکثر ${toFaDigits(TICKET_SUBJECT_MAX)} حرفه.`),
  category: z.enum(ticketCategoryEnum.enumValues, { error: "یه دسته انتخاب کنید." }),
  orderNumber: z.string().trim().max(32).optional(),
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function readAttachmentIds(formData: FormData): string[] {
  return [...new Set(formData.getAll("attachmentId").map(String).filter((value) => UUID.test(value)))].slice(0, 8);
}

function readReplyToMessageId(formData: FormData): string | null {
  const value = String(formData.get("replyToMessageId") ?? "").trim();
  return value && UUID.test(value) ? value : null;
}

async function resolveReplyToMessageId(tx: Tx, ticketId: string, requestedId: string | null): Promise<string | null> {
  if (!requestedId) return null;
  const [message] = await tx
    .select({ id: supportTicketMessages.id })
    .from(supportTicketMessages)
    .where(and(eq(supportTicketMessages.id, requestedId), eq(supportTicketMessages.ticketId, ticketId)))
    .limit(1);
  if (!message) throw new Error("پیام مرجع پیدا نشد.");
  return message.id;
}

function parseMessageBody(value: unknown, hasAttachment: boolean): { ok: true; value: string } | { ok: false; state: TicketFormState } {
  const raw = String(value ?? "").trim();
  if (!raw && hasAttachment) return { ok: true, value: "" };
  if (!raw) return { ok: false, state: { status: "error", errors: { body: "متن پیام رو بنویسید یا یک پیوست اضافه کنید." } } };
  const parsed = bodySchema.safeParse(raw);
  if (!parsed.success) return { ok: false, state: { status: "error", errors: { body: parsed.error.issues[0]?.message ?? "متن پیام رو بنویسید." } } };
  return { ok: true, value: parsed.data };
}

function applyTemplateTokens(body: string, customerName: string | null | undefined, ticketNumber: string): string {
  return body
    .replace(/\{\{\s*customerName\s*\}\}/gi, customerName?.trim() || "دوست عزیز")
    .replace(/\{\{\s*ticketNumber\s*\}\}/gi, ticketNumber);
}

async function attachPendingUploads(
  tx: Tx,
  messageId: string,
  ids: string[],
  owner: { ticketId: string; customerId?: string; userId?: string; allowUnassigned?: boolean },
): Promise<void> {
  if (ids.length === 0) return;
  const ownerClause = owner.customerId
    ? eq(supportTicketUploads.customerId, owner.customerId)
    : eq(supportTicketUploads.userId, owner.userId!);
  const ticketClause = owner.allowUnassigned
    ? or(eq(supportTicketUploads.ticketId, owner.ticketId), isNull(supportTicketUploads.ticketId))
    : eq(supportTicketUploads.ticketId, owner.ticketId);
  const uploads = await tx
    .select()
    .from(supportTicketUploads)
    .where(and(inArray(supportTicketUploads.id, ids), ownerClause, ticketClause, gt(supportTicketUploads.expiresAt, new Date())));
  if (uploads.length !== ids.length) throw new Error("پیوست معتبر نیست یا منقضی شده است.");

  await tx.insert(supportTicketAttachments).values(
    uploads.map((upload) => ({
      messageId,
      storageKey: upload.storageKey,
      filename: upload.filename,
      mimeType: upload.mimeType,
      sizeBytes: upload.sizeBytes,
      width: upload.width,
      height: upload.height,
    })),
  );
  await tx.delete(supportTicketUploads).where(inArray(supportTicketUploads.id, ids));
}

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
  const attachmentIds = readAttachmentIds(formData);
  const body = parseMessageBody(formData.get("body"), attachmentIds.length > 0);
  if (!body.ok) return body.state;

  const parsed = newTicketSchema.safeParse({
    subject: formData.get("subject") ?? "",
    category: formData.get("category") ?? "",
    orderNumber: formData.get("orderNumber") || undefined,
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
      .where(and(eq(orders.number, parsed.data.orderNumber), ownedBy(customer)))
      .limit(1);
    orderId = order?.id ?? null;
  }

  const now = new Date();
  let number: string;
  try {
    number = await db.transaction(async (tx) => {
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
      const [message] = await tx
        .insert(supportTicketMessages)
        .values({ ticketId: ticket!.id, author: "CUSTOMER", body: body.value, createdAt: now })
        .returning({ id: supportTicketMessages.id });
      await attachPendingUploads(tx, message!.id, attachmentIds, {
        ticketId: ticket!.id,
        customerId: customer.id,
        allowUnassigned: true,
      });
      return ticketNumber;
    });
  } catch (error) {
    if (error instanceof Error && ["پیوست معتبر نیست یا منقضی شده است.", "پیام مرجع پیدا نشد."].includes(error.message)) {
      return { status: "error", message: error.message };
    }
    throw error;
  }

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
  const attachmentIds = readAttachmentIds(formData);
  const replyToMessageId = readReplyToMessageId(formData);
  const body = parseMessageBody(formData.get("body"), attachmentIds.length > 0);
  if (!body.ok) return body.state;

  const blocked = limited(`ticket-reply:${customer.id}`, RATE_LIMITS.ticketReply);
  if (blocked) return { status: "error", message: blocked };

  const [ticket] = await db
    .select({ id: supportTickets.id })
    .from(supportTickets)
    .where(and(eq(supportTickets.number, number), eq(supportTickets.customerId, customer.id)))
    .limit(1);
  if (!ticket) return { status: "error", message: "این تیکت پیدا نشد." };

  const now = new Date();
  try {
    await db.transaction(async (tx) => {
      const resolvedReplyToMessageId = await resolveReplyToMessageId(tx, ticket.id, replyToMessageId);
      const [message] = await tx
        .insert(supportTicketMessages)
        .values({
          ticketId: ticket.id,
          author: "CUSTOMER",
          replyToMessageId: resolvedReplyToMessageId,
          body: body.value,
          createdAt: now,
        })
        .returning({ id: supportTicketMessages.id });
      await attachPendingUploads(tx, message!.id, attachmentIds, { ticketId: ticket.id, customerId: customer.id });
    await tx
      .update(supportTickets)
      .set({ status: "OPEN", lastMessageAt: now, customerReadAt: now, closedAt: null, updatedAt: now })
      .where(eq(supportTickets.id, ticket.id));
    });
  } catch (error) {
    if (error instanceof Error && ["پیوست معتبر نیست یا منقضی شده است.", "پیام مرجع پیدا نشد."].includes(error.message)) {
      return { status: "error", message: error.message };
    }
    throw error;
  }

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

const satisfactionRatingSchema = z.coerce.number().int().min(1).max(5);
const satisfactionCommentSchema = z.string().trim().max(800, "نظر شما حداکثر ۸۰۰ کاراکتر می‌تونه باشه.");

/** ثبت یک‌بارهٔ رضایت مشتری برای تیکتی که بسته شده است. */
export async function rateTicket(_prev: TicketFormState, formData: FormData): Promise<TicketFormState> {
  const customer = await requireCustomer();
  const number = String(formData.get("number") ?? "");
  const parsed = satisfactionRatingSchema.safeParse(formData.get("rating"));
  if (!parsed.success) return { status: "error", message: "لطفاً یک امتیاز از یک تا پنج ستاره انتخاب کنید." };
  const parsedComment = satisfactionCommentSchema.safeParse(String(formData.get("comment") ?? ""));
  if (!parsedComment.success) return { status: "error", message: parsedComment.error.issues[0]?.message ?? "نظر شما خیلی طولانی است." };

  const now = new Date();
  const [ticket] = await db
    .update(supportTickets)
    .set({
      satisfactionRating: parsed.data,
      satisfactionComment: parsedComment.data || null,
      satisfactionRatedAt: now,
      updatedAt: now,
    })
    .where(
      and(
        eq(supportTickets.number, number),
        eq(supportTickets.customerId, customer.id),
        eq(supportTickets.status, "CLOSED"),
        isNull(supportTickets.satisfactionRating),
      ),
    )
    .returning({ number: supportTickets.number });

  if (!ticket) return { status: "error", message: "این تیکت بسته نشده یا قبلاً امتیازدهی شده است." };
  revalidatePath(`/account/tickets/${encodeURIComponent(number)}`);
  revalidatePath("/account/tickets");
  return { status: "success", message: "ممنون از امتیاز شما؛ نظر شما برای بهتر شدن پشتیبانی ثبت شد." };
}

/* -------------------------------------------------------------------------- */
/*  پنل                                                                         */
/* -------------------------------------------------------------------------- */

async function staffGuard(fn: () => Promise<TicketFormState>): Promise<TicketFormState> {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof AuthError) return { status: "error", message: error.message };
    if (error instanceof Error && error.message === "پیوست معتبر نیست یا منقضی شده است.") {
      return { status: "error", message: error.message };
    }
    console.error("[support]", error);
    return { status: "error", message: "عملیات ناموفق بود. جزئیات در لاگ سرور ثبت شد." };
  }
}

export async function replyAsStaff(_prev: TicketFormState, formData: FormData): Promise<TicketFormState> {
  return staffGuard(async () => {
    const user = await requireWritePermission("messages");
    const ticketId = String(formData.get("ticketId") ?? "");
    const closeAfter = formData.get("close") === "1";
    const attachmentIds = readAttachmentIds(formData);
    const replyToMessageId = readReplyToMessageId(formData);
    const [ticketInfo] = await db
      .select({ number: supportTickets.number, customerName: customers.fullName })
      .from(supportTickets)
      .innerJoin(customers, eq(customers.id, supportTickets.customerId))
      .where(eq(supportTickets.id, ticketId))
      .limit(1);
    if (!ticketInfo) return { status: "error", message: "تیکت پیدا نشد." };
    const body = parseMessageBody(
      applyTemplateTokens(String(formData.get("body") ?? ""), ticketInfo.customerName, ticketInfo.number),
      attachmentIds.length > 0,
    );
    if (!body.ok) return body.state;

    const now = new Date();
    const status: TicketStatus = closeAfter ? "CLOSED" : "ANSWERED";
    const updated = await db.transaction(async (tx) => {
      const [ticket] = await tx
        .update(supportTickets)
        .set({ status, lastMessageAt: now, staffReadAt: now, closedAt: closeAfter ? now : null, updatedAt: now })
        .where(eq(supportTickets.id, ticketId))
        .returning({ number: supportTickets.number });
      if (!ticket) return null;
      const resolvedReplyToMessageId = await resolveReplyToMessageId(tx, ticketId, replyToMessageId);
      const [message] = await tx
        .insert(supportTicketMessages)
        .values({
          ticketId,
          author: "STAFF",
          userId: user.id,
          replyToMessageId: resolvedReplyToMessageId,
          body: body.value,
          createdAt: now,
        })
        .returning({ id: supportTicketMessages.id });
      await attachPendingUploads(tx, message!.id, attachmentIds, { ticketId, userId: user.id });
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
    revalidatePath(`/account/tickets/${encodeURIComponent(updated.number)}`);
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
    revalidatePath(`/account/tickets/${encodeURIComponent(ticket.number)}`);
    return { status: "success", message: "وضعیت به‌روزرسانی شد." };
  });
}
