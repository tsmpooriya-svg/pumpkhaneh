/**
 * خواندنی‌های تیکت پشتیبانی.
 *
 * پرسش‌های مشتری همیشه با شناسهٔ مشتری محدود می‌شوند؛ هیچ تیکتی فقط با
 * شماره‌اش برنمی‌گردد. نام کارشناس از حساب کاربری واقعیِ پاسخ‌دهنده خوانده می‌شود.
 */
import "server-only";

import { and, count, desc, eq, gt, inArray, isNull, or, sql, type SQL } from "drizzle-orm";

import { db } from "@/db";
import {
  customers,
  orders,
  supportTicketAttachments,
  supportTicketCustomerPresence,
  supportTicketMessages,
  supportTicketPresence,
  supportTickets,
  users,
  type TicketCategory,
  type TicketStatus,
} from "@/db/schema";
import { getStorage } from "@/lib/storage";
import { PAGE_SIZE } from "@/lib/constants";
import { FOLD_FROM, FOLD_TO } from "@/lib/search-text";
import { adminTextSearch } from "@/modules/admin/text-search";

export type TicketRow = {
  id: string;
  number: string;
  subject: string;
  category: TicketCategory;
  status: TicketStatus;
  lastMessageAt: Date;
  createdAt: Date;
  unread: boolean;
};

export type TicketReplyTarget = {
  id: string;
  author: "CUSTOMER" | "STAFF";
  staffName: string | null;
  body: string;
};

export type TicketMessage = {
  id: string;
  author: "CUSTOMER" | "STAFF";
  staffName: string | null;
  body: string;
  createdAt: Date;
  replyToMessageId: string | null;
  replyTo: TicketReplyTarget | null;
  attachments: TicketAttachment[];
};

export type TicketAttachment = {
  id: string;
  url: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
};

export type OnlineStaff = {
  id: string;
  name: string;
};

export type OnlineCustomer = {
  id: string;
  name: string;
};

export type TicketPresence = {
  onlineStaff: OnlineStaff[];
  onlineCustomers: OnlineCustomer[];
  typingStaff: OnlineStaff[];
  typingCustomers: OnlineCustomer[];
};

const ONLINE_STAFF_WINDOW_MS = 30_000;

/** وضعیت آنلاین و در حال نوشتن هر دو طرف همان تیکت. */
export async function getTicketPresence(ticketId: string): Promise<TicketPresence> {
  const seenAfter = new Date(Date.now() - ONLINE_STAFF_WINDOW_MS);
  const [staffRows, customerRows] = await Promise.all([
    db
      .select({ id: users.id, name: users.name, isTyping: supportTicketPresence.isTyping })
      .from(supportTicketPresence)
      .innerJoin(users, eq(users.id, supportTicketPresence.userId))
      .where(
        and(
          eq(supportTicketPresence.ticketId, ticketId),
          gt(supportTicketPresence.lastSeenAt, seenAfter),
          eq(users.isActive, true),
        ),
      )
      .orderBy(desc(supportTicketPresence.lastSeenAt)),
    db
      .select({ id: customers.id, name: customers.fullName, isTyping: supportTicketCustomerPresence.isTyping })
      .from(supportTicketCustomerPresence)
      .innerJoin(customers, eq(customers.id, supportTicketCustomerPresence.customerId))
      .where(
        and(
          eq(supportTicketCustomerPresence.ticketId, ticketId),
          gt(supportTicketCustomerPresence.lastSeenAt, seenAfter),
        ),
      )
      .orderBy(desc(supportTicketCustomerPresence.lastSeenAt)),
  ]);

  return {
    onlineStaff: staffRows.map(({ id, name }) => ({ id, name })),
    onlineCustomers: customerRows.map(({ id, name }) => ({ id, name })),
    typingStaff: staffRows.filter((row) => row.isTyping).map(({ id, name }) => ({ id, name })),
    typingCustomers: customerRows.filter((row) => row.isTyping).map(({ id, name }) => ({ id, name })),
  };
}

/** «خوانده‌نشده» یعنی آخرین پیام بعد از آخرین بازدید این طرف آمده است */
const unreadFor = (readAt: typeof supportTickets.customerReadAt | typeof supportTickets.staffReadAt) =>
  sql<boolean>`(${readAt} IS NULL OR ${supportTickets.lastMessageAt} > ${readAt})`;

/* -------------------------------------------------------------------------- */
/*  مشتری                                                                       */
/* -------------------------------------------------------------------------- */

export async function listCustomerTickets(customerId: string, limit = 100): Promise<TicketRow[]> {
  return db
    .select({
      id: supportTickets.id,
      number: supportTickets.number,
      subject: supportTickets.subject,
      category: supportTickets.category,
      status: supportTickets.status,
      lastMessageAt: supportTickets.lastMessageAt,
      createdAt: supportTickets.createdAt,
      // تیکتی که خود مشتری آخرین پیامش را داده، برایش تازه نیست
      unread: sql<boolean>`(${supportTickets.status} = 'ANSWERED' AND ${unreadFor(supportTickets.customerReadAt)})`,
    })
    .from(supportTickets)
    .where(eq(supportTickets.customerId, customerId))
    .orderBy(desc(supportTickets.lastMessageAt))
    .limit(limit);
}

export async function countCustomerUnreadTickets(customerId: string): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(supportTickets)
    .where(
      and(
        eq(supportTickets.customerId, customerId),
        eq(supportTickets.status, "ANSWERED"),
        or(isNull(supportTickets.customerReadAt), gt(supportTickets.lastMessageAt, supportTickets.customerReadAt)),
      ),
    );
  return row?.total ?? 0;
}

export async function getCustomerTicket(customerId: string, number: string) {
  const [ticket] = await db
    .select({
      id: supportTickets.id,
      number: supportTickets.number,
      subject: supportTickets.subject,
      category: supportTickets.category,
      status: supportTickets.status,
      satisfactionRating: supportTickets.satisfactionRating,
      satisfactionComment: supportTickets.satisfactionComment,
      createdAt: supportTickets.createdAt,
      orderNumber: orders.number,
    })
    .from(supportTickets)
    .leftJoin(orders, eq(orders.id, supportTickets.orderId))
    .where(and(eq(supportTickets.customerId, customerId), eq(supportTickets.number, number)))
    .limit(1);
  if (!ticket) return null;

  const [messages, presence] = await Promise.all([listMessages(ticket.id), getTicketPresence(ticket.id)]);
  return { ...ticket, messages, presence };
}

/* -------------------------------------------------------------------------- */
/*  پنل                                                                         */
/* -------------------------------------------------------------------------- */

export type StaffTicketRow = TicketRow & {
  customerId: string;
  customerName: string;
  customerPhone: string;
};

export async function listTickets({ status, q, page = 1 }: { status?: TicketStatus; q?: string; page?: number }) {
  /*
    جستجو در شمارهٔ تیکت، موضوع، نام/شمارهٔ مشتری و متن همهٔ پیام‌ها — مشتری
    زنگ می‌زند و می‌گوید «همان که دربارهٔ صدای پمپ نوشتم»؛ کارشناس باید با
    همان واژه‌ها تیکت را پیدا کند، نه با ورق زدن فهرست.
  */
  const text = adminTextSearch(q, {
    columns: [supportTickets.number, supportTickets.subject, customers.fullName, customers.phone],
    extra: (pattern) => [
      sql`exists (select 1 from ${supportTicketMessages} m
        where m.ticket_id = ${supportTickets.id}
          and translate(m.body, ${FOLD_FROM}, ${FOLD_TO}) ilike ${pattern})`,
    ],
  });
  const where: SQL | undefined = and(status ? eq(supportTickets.status, status) : undefined, text);
  const size = PAGE_SIZE.admin;

  const [items, [totalRow]] = await Promise.all([
    db
      .select({
        id: supportTickets.id,
        number: supportTickets.number,
        subject: supportTickets.subject,
        category: supportTickets.category,
        status: supportTickets.status,
        lastMessageAt: supportTickets.lastMessageAt,
        createdAt: supportTickets.createdAt,
        unread: sql<boolean>`(${supportTickets.status} = 'OPEN' AND ${unreadFor(supportTickets.staffReadAt)})`,
        customerId: customers.id,
        customerName: customers.fullName,
        customerPhone: customers.phone,
      })
      .from(supportTickets)
      .innerJoin(customers, eq(customers.id, supportTickets.customerId))
      .where(where)
      // تیکت‌های منتظر جواب ما همیشه بالا، بعد تازه‌ترین گفت‌وگو
      .orderBy(sql`(${supportTickets.status} = 'OPEN') DESC`, desc(supportTickets.lastMessageAt))
      .limit(size)
      .offset((page - 1) * size),
    db
      .select({ total: count() })
      .from(supportTickets)
      .innerJoin(customers, eq(customers.id, supportTickets.customerId))
      .where(where),
  ]);

  const total = totalRow?.total ?? 0;
  return { items: items satisfies StaffTicketRow[], total, pageCount: Math.max(1, Math.ceil(total / size)) };
}

export async function countTicketsByStatus(): Promise<Record<TicketStatus, number>> {
  const rows = await db
    .select({ status: supportTickets.status, total: count() })
    .from(supportTickets)
    .groupBy(supportTickets.status);
  const result: Record<TicketStatus, number> = { OPEN: 0, ANSWERED: 0, CLOSED: 0 };
  for (const row of rows) result[row.status] = row.total;
  return result;
}

/** برای عدد کنار منوی پنل */
export async function countOpenTickets(): Promise<number> {
  const [row] = await db.select({ total: count() }).from(supportTickets).where(eq(supportTickets.status, "OPEN"));
  return row?.total ?? 0;
}

export async function getTicket(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [ticket] = await db
    .select({
      id: supportTickets.id,
      number: supportTickets.number,
      subject: supportTickets.subject,
      category: supportTickets.category,
      status: supportTickets.status,
      satisfactionRating: supportTickets.satisfactionRating,
      satisfactionComment: supportTickets.satisfactionComment,
      createdAt: supportTickets.createdAt,
      orderId: supportTickets.orderId,
      orderNumber: orders.number,
      customerId: customers.id,
      customerName: customers.fullName,
      customerPhone: customers.phone,
    })
    .from(supportTickets)
    .innerJoin(customers, eq(customers.id, supportTickets.customerId))
    .leftJoin(orders, eq(orders.id, supportTickets.orderId))
    .where(eq(supportTickets.id, id))
    .limit(1);
  if (!ticket) return null;

  const [messages, presence] = await Promise.all([listMessages(ticket.id), getTicketPresence(ticket.id)]);
  return { ...ticket, messages, presence };
}

export async function listMessages(ticketId: string): Promise<TicketMessage[]> {
  const rows = await db
    .select({
      id: supportTicketMessages.id,
      author: supportTicketMessages.author,
      staffName: users.name,
      body: supportTicketMessages.body,
      createdAt: supportTicketMessages.createdAt,
      replyToMessageId: supportTicketMessages.replyToMessageId,
    })
    .from(supportTicketMessages)
    .leftJoin(users, eq(users.id, supportTicketMessages.userId))
    .where(eq(supportTicketMessages.ticketId, ticketId))
    .orderBy(supportTicketMessages.createdAt);
  const messageIds = rows.map((row) => row.id);
  const attachmentRows = messageIds.length
    ? await db
        .select({
          id: supportTicketAttachments.id,
          messageId: supportTicketAttachments.messageId,
          storageKey: supportTicketAttachments.storageKey,
          filename: supportTicketAttachments.filename,
          mimeType: supportTicketAttachments.mimeType,
          sizeBytes: supportTicketAttachments.sizeBytes,
          width: supportTicketAttachments.width,
          height: supportTicketAttachments.height,
        })
        .from(supportTicketAttachments)
        .where(inArray(supportTicketAttachments.messageId, messageIds))
    : [];
  const storage = getStorage();
  const rowsById = new Map(rows.map((row) => [row.id, row]));
  const attachmentsByMessage = new Map<string, TicketAttachment[]>();
  for (const attachment of attachmentRows) {
    const list = attachmentsByMessage.get(attachment.messageId) ?? [];
    list.push({
      id: attachment.id,
      url: storage.publicUrl(attachment.storageKey),
      filename: attachment.filename,
      mimeType: attachment.mimeType,
      sizeBytes: attachment.sizeBytes,
      width: attachment.width,
      height: attachment.height,
    });
    attachmentsByMessage.set(attachment.messageId, list);
  }
  return rows.map((row) => ({
    ...row,
    replyTo: row.replyToMessageId
      ? (() => {
          const target = rowsById.get(row.replyToMessageId);
          return target
            ? {
                id: target.id,
                author: target.author,
                staffName: target.staffName,
                body: target.body,
              }
            : null;
        })()
      : null,
    attachments: attachmentsByMessage.get(row.id) ?? [],
  }));
}

/** متادیتای سبک برای stream؛ پیام‌ها فقط وقتی lastMessageAt عوض شود خوانده می‌شوند. */
export async function getTicketRealtimeMeta(ticketId: string) {
  const [ticket] = await db
    .select({
      status: supportTickets.status,
      satisfactionRating: supportTickets.satisfactionRating,
      lastMessageAt: supportTickets.lastMessageAt,
    })
    .from(supportTickets)
    .where(eq(supportTickets.id, ticketId))
    .limit(1);
  return ticket ?? null;
}

/* -------------------------------------------------------------------------- */
/*  خوانده شدن                                                                   */
/* -------------------------------------------------------------------------- */

/** وقتی صفحهٔ گفت‌وگو باز می‌شود؛ خطایش نباید صفحه را بشکند */
export async function markTicketRead(ticketId: string, side: "customer" | "staff"): Promise<void> {
  try {
    await db
      .update(supportTickets)
      .set(side === "customer" ? { customerReadAt: new Date() } : { staffReadAt: new Date() })
      .where(eq(supportTickets.id, ticketId));
  } catch (error) {
    console.error("[support] markTicketRead", error);
  }
}
