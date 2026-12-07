import { NextResponse } from "next/server";

import { googleConfigured } from "@/modules/account/google";
import { otpAvailable } from "@/modules/account/otp";
import { getCurrentCustomer } from "@/modules/account/session";
import { listAddresses } from "@/modules/account/queries";

/**
 * حساب جاری برای کامپوننت‌های کلاینت (آیکون هدر، پر کردن خودکار فرم استعلام).
 *
 * صفحه‌های کاتالوگ استاتیک/ISR می‌مانند و کوکی نمی‌خوانند؛ این درخواست بعد از
 * بارگذاری از مرورگر می‌آید و سرعت صفحه را نمی‌گیرد.
 */
export async function GET() {
  const customer = await getCurrentCustomer();
  if (!customer) {
    return NextResponse.json(
      { customer: null, login: { otp: otpAvailable(), google: googleConfigured() } },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
  const addresses = await listAddresses(customer.id);
  const main = addresses[0];
  return NextResponse.json(
    {
      customer: {
        fullName: customer.fullName,
        phone: customer.phone,
        email: customer.email,
        companyName: customer.companyName,
        city: main?.city ?? customer.city,
      },
    },
    { headers: { "Cache-Control": "no-store, private" } },
  );
}
