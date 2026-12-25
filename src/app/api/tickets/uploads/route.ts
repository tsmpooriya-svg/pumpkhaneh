import { randomUUID } from "node:crypto";

import { and, eq, isNull, lt } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { supportTicketUploads, supportTickets } from "@/db/schema";
import { AuthError, requireWritePermission } from "@/lib/auth";
import { checkDeclaredLength } from "@/lib/http/body-limit";
import { describeTicketAttachment, MediaValidationError, maxUploadBytes, maxUploadMb, processTicketImage } from "@/lib/media/process";
import { getStorage } from "@/lib/storage";
import { getCurrentCustomer } from "@/modules/account/session";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function getOwner(request: Request) {
  const formSide = request.headers.get("x-ticket-side") ?? "";
  const side = formSide === "staff" || formSide === "customer" ? formSide : null;
  if (!side) return { error: NextResponse.json({ error: "نوع ارسال نامعتبر است." }, { status: 400 }) };

  let customerId: string | null = null;
  let userId: string | null = null;
  let ticketId: string | null = null;
  if (side === "customer") {
    const customer = await getCurrentCustomer();
    if (!customer) return { error: NextResponse.json({ error: "برای ارسال تصویر وارد حساب شوید." }, { status: 401 }) };
    customerId = customer.id;
    const number = request.headers.get("x-ticket-number")?.trim();
    if (number) {
      const [ticket] = await db.select({ id: supportTickets.id }).from(supportTickets).where(and(eq(supportTickets.number, number), eq(supportTickets.customerId, customer.id))).limit(1);
      if (!ticket) return { error: NextResponse.json({ error: "این تیکت پیدا نشد." }, { status: 404 }) };
      ticketId = ticket.id;
    }
  } else {
    try {
      const user = await requireWritePermission("messages");
      userId = user.id;
    } catch (error) {
      if (error instanceof AuthError) return { error: NextResponse.json({ error: error.message }, { status: 403 }) };
      throw error;
    }
    const rawTicketId = request.headers.get("x-ticket-id")?.trim() ?? "";
    if (!UUID.test(rawTicketId)) return { error: NextResponse.json({ error: "شناسه تیکت نامعتبر است." }, { status: 400 }) };
    const [ticket] = await db.select({ id: supportTickets.id }).from(supportTickets).where(eq(supportTickets.id, rawTicketId)).limit(1);
    if (!ticket) return { error: NextResponse.json({ error: "این تیکت پیدا نشد." }, { status: 404 }) };
    ticketId = ticket.id;
  }
  return { side, customerId, userId, ticketId };
}

/**
 * آپلود پیوست تیکت. فایل قبل از ارسال پیام در جدول موقت ثبت می‌شود و اکشن
 * ارسال فقط همان فایل‌هایی را claim می‌کند که به نشست فعلی تعلق دارند.
 */
export async function POST(request: Request): Promise<Response> {
  const owner = await getOwner(request);
  if (owner.error) return owner.error;
  const { customerId, userId, ticketId } = owner;

  const lengthCheck = checkDeclaredLength(request, Math.ceil(maxUploadBytes() * 1.15), { requireLength: true });
  if (lengthCheck === "too-large") {
    return NextResponse.json({ error: `حجم فایل بیش از ${maxUploadMb()} مگابایت است.` }, { status: 413 });
  }
  if (lengthCheck === "length-required") return NextResponse.json({ error: "طول درخواست مشخص نیست." }, { status: 411 });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "داده ارسالی نامعتبر است." }, { status: 400 });
  }
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "فایلی ارسال نشده است." }, { status: 400 });

  const buffer = Buffer.from(await file.arrayBuffer());
  let descriptor;
  let storedData = Buffer.from(buffer);
  let storedMime = file.type || "application/octet-stream";
  let width: number | null = null;
  let height: number | null = null;
  try {
    descriptor = describeTicketAttachment(buffer, file.type, file.name);
    storedMime = descriptor.mimeType;
    if (descriptor.kind === "image") {
      const processed = await processTicketImage(buffer);
      storedData = Buffer.from(processed.display);
      width = processed.width;
      height = processed.height;
    }
  } catch (error) {
    if (error instanceof MediaValidationError) return NextResponse.json({ error: error.message }, { status: 400 });
    throw error;
  }

  const uploadId = randomUUID();
  const storageKey = `tickets/${ticketId ?? "pending"}/${uploadId}.${descriptor!.extension}`;
  const storage = getStorage();
  try {
    await storage.put(storageKey, storedData, storedMime);
    const [upload] = await db
      .insert(supportTicketUploads)
      .values({
        id: uploadId,
        ticketId,
        customerId,
        userId,
        storageKey,
        filename: (file.name || (descriptor!.kind === "audio" ? "پیام صوتی" : "پیوست")).slice(0, 220),
        mimeType: storedMime,
        sizeBytes: buffer.length,
        width,
        height,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      })
      .returning({ id: supportTicketUploads.id, filename: supportTicketUploads.filename, mimeType: supportTicketUploads.mimeType, sizeBytes: supportTicketUploads.sizeBytes, width: supportTicketUploads.width, height: supportTicketUploads.height });

    return NextResponse.json({
      id: upload!.id,
      filename: upload!.filename,
      mimeType: upload!.mimeType,
      sizeBytes: upload!.sizeBytes,
      width: upload!.width,
      height: upload!.height,
      url: storage.publicUrl(storageKey),
    });
  } catch {
    await storage.delete(storageKey).catch(() => {});
    return NextResponse.json({ error: "ذخیره‌سازی پیوست ناموفق بود." }, { status: 500 });
  } finally {
    // پاک‌سازی تنبل فایل‌های منقضی؛ رکوردهای مصرف‌شده اصلاً در این جدول نمی‌مانند.
    await db.delete(supportTicketUploads).where(lt(supportTicketUploads.expiresAt, new Date())).catch(() => {});
  }
}

export async function DELETE(request: Request): Promise<Response> {
  const id = new URL(request.url).searchParams.get("id")?.trim() ?? "";
  if (!UUID.test(id)) return NextResponse.json({ error: "شناسه پیوست نامعتبر است." }, { status: 400 });
  const owner = await getOwner(request);
  if (owner.error) return owner.error;
  const ownerClause = owner.customerId ? eq(supportTicketUploads.customerId, owner.customerId) : eq(supportTicketUploads.userId, owner.userId!);
  const ticketClause = owner.ticketId ? eq(supportTicketUploads.ticketId, owner.ticketId) : isNull(supportTicketUploads.ticketId);
  const [upload] = await db
    .select({ storageKey: supportTicketUploads.storageKey })
    .from(supportTicketUploads)
    .where(and(eq(supportTicketUploads.id, id), ownerClause, ticketClause))
    .limit(1);
  if (!upload) return NextResponse.json({ error: "پیوست پیدا نشد." }, { status: 404 });
  await db.delete(supportTicketUploads).where(eq(supportTicketUploads.id, id));
  await getStorage().delete(upload.storageKey).catch(() => {});
  return new Response(null, { status: 204 });
}
