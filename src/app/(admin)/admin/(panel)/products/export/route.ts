import { logActivity } from "@/lib/activity";
import { AuthError, requirePermission } from "@/lib/auth";
import { PRICE_MODE, PRODUCT_STATUS, STOCK_STATUS } from "@/lib/constants";
import { formatDateTime } from "@/lib/utils";
import { parseProductFilters } from "@/modules/admin/product-filters";
import { listAdminProductsForExport } from "@/modules/admin/queries";

/**
 * خروجی اکسل (CSV) فهرست محصولات با همان فیلترهای صفحه — برای بازبینی قیمت و
 * موجودی، فهرست محصولات بی‌عکس، یا فرستادن فهرست یک برند برای تأمین‌کننده.
 *
 * CSV با BOM؛ اکسل بدون BOM متن فارسی را به‌هم‌ریخته نشان می‌دهد. خانه‌ای که با
 * = + - @ شروع شود یک ' جلویش می‌گیرد تا اکسل آن را فرمول اجرا نکند.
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
    user = await requirePermission("products");
  } catch (error) {
    if (error instanceof AuthError) return new Response(error.message, { status: 403 });
    throw error;
  }

  const url = new URL(request.url);
  const filters = parseProductFilters(Object.fromEntries(url.searchParams));
  const rows = await listAdminProductsForExport(filters);

  const head = [
    "کد کالا",
    "نام محصول",
    "مدل",
    "دسته",
    "برند",
    "وضعیت انتشار",
    "حالت قیمت",
    "قیمت (تومان)",
    "موجودی",
    "شاخص",
    "تعداد عکس",
    "بازدید",
    "سفارش",
    "آخرین ویرایش",
    "نشانی در سایت",
  ];

  const lines = rows.map((r) =>
    [
      r.sku,
      r.name,
      r.model,
      r.categoryName,
      r.brandName,
      PRODUCT_STATUS[r.status].label,
      PRICE_MODE[r.priceMode].label,
      r.price && r.price > 0 ? r.price : "",
      STOCK_STATUS[r.stockStatus].label,
      r.isFeatured ? "بله" : "",
      r.photoCount,
      r.viewCount,
      r.orderCount,
      formatDateTime(r.updatedAt),
      `${url.origin}/products/${r.slug}`,
    ]
      .map(cell)
      .join(","),
  );

  await logActivity({
    userId: user.id,
    action: "export",
    entity: "product",
    summary: `خروجی اکسل ${rows.length} محصول`,
    meta: { filters },
  });

  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(`﻿${[head.map(cell).join(","), ...lines].join("\r\n")}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="products-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
