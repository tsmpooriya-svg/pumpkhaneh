import { logActivity } from "@/lib/activity";
import { AuthError, requirePermission } from "@/lib/auth";
import { ORDER_PRIORITY, ORDER_SOURCE, ORDER_STATUS, ORDER_TYPE, PAYMENT_STATUS } from "@/lib/constants";
import { formatDateTime } from "@/lib/utils";
import { parseOrderFilters } from "@/modules/admin/order-filters";
import { listOrdersForExport } from "@/modules/admin/queries";

/**
 * خروجی اکسل (CSV) فهرست سفارش‌ها با همان فیلترهای صفحه.
 *
 * CSV با BOM؛ اکسل بدون BOM متن فارسی را به‌هم‌ریخته نشان می‌دهد. خانه‌ای که با
 * = + - @ شروع شود یک ' جلویش می‌گیرد تا اکسل آن را فرمول اجرا نکند — نام و
 * شرکت را خود مشتری در فرم سفارش می‌نویسد.
 */
export const dynamic = "force-dynamic";

const FORMULA_START = /^[=+\-@\t\r]/;

function cell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  let text = String(value);
  if (typeof value === "string" && FORMULA_START.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export async function GET(request: Request): Promise<Response> {
  let user;
  try {
    user = await requirePermission("orders");
  } catch (error) {
    if (error instanceof AuthError) return new Response(error.message, { status: 403 });
    throw error;
  }

  const url = new URL(request.url);
  const filters = parseOrderFilters(Object.fromEntries(url.searchParams));
  const rows = await listOrdersForExport(filters);

  const head = [
    "شماره سفارش",
    "نوع",
    "وضعیت",
    "اولویت",
    "منبع",
    "نام مشتری",
    "تلفن",
    "شرکت",
    "شهر",
    "تعداد کالا",
    "محصولات",
    "مبلغ (تومان)",
    "پرداخت",
    "کارشناس",
    "زمان ثبت",
  ];

  const lines = rows.map((r) =>
    [
      r.number,
      ORDER_TYPE[r.type].label,
      ORDER_STATUS[r.status].label,
      ORDER_PRIORITY[r.priority].label,
      ORDER_SOURCE[r.source].label,
      r.contactName,
      r.contactPhone,
      r.contactCompany,
      r.contactCity,
      r.itemCount,
      r.itemNames,
      r.total > 0 ? r.total : "",
      PAYMENT_STATUS[r.paymentStatus].label,
      r.assigneeName,
      formatDateTime(r.createdAt),
    ]
      .map(cell)
      .join(","),
  );

  await logActivity({
    userId: user.id,
    action: "export",
    entity: "order",
    summary: `خروجی اکسل ${rows.length} سفارش`,
    meta: { filters },
  });

  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(`﻿${[head.map(cell).join(","), ...lines].join("\r\n")}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="orders-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
