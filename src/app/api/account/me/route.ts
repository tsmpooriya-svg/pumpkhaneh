/**
 * اطلاعات تماس مشتری واردشده، برای پر کردن خودکار فرم استعلام.
 *
 * فقط فیلدهایی که فرم لازم دارد؛ بدون ورود، customer تهی است. هرگز کش نمی‌شود
 * چون پاسخ به کوکی همان مرورگر وابسته است.
 */
import { NextResponse } from "next/server";

import { getCurrentCustomer } from "@/lib/customer-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const customer = await getCurrentCustomer();
  const body = customer
    ? {
        customer: {
          fullName: customer.fullName === customer.phone ? "" : customer.fullName,
          phone: customer.phone,
          email: customer.email ?? "",
          companyName: customer.companyName ?? "",
          city: customer.city ?? "",
        },
      }
    : { customer: null };
  return NextResponse.json(body, { headers: { "Cache-Control": "private, no-store" } });
}
