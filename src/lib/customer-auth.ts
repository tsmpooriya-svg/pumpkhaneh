/**
 * =============================================================================
 *  احراز هویت مشتری
 * =============================================================================
 *  همان الگوی پنل مدیریت (src/lib/auth.ts): توکن مبهم در کوکی httpOnly و فقط
 *  درهم SHA-256 آن در پایگاه داده. ولی کوکی، جدول و مدت نشست جداست — نشست
 *  مشتری هرگز در پنل اعتبار ندارد و برعکس.
 *
 *  هویت مشتری همان شمارهٔ موبایل است که با کد پیامکی ثابت کرده مال خودش است.
 *  پرونده‌هایی که پیش‌تر با همین شماره ثبت شده‌اند، پس از ورود در «سفارش‌های
 *  من» دیده می‌شوند.
 * =============================================================================
 */
import "server-only";

import { createHash, randomBytes, randomInt } from "node:crypto";
import { cache } from "react";

import { eq, lt } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { db } from "@/db";
import { customerSessions, customers } from "@/db/schema";
import { getClientIp } from "@/lib/auth";

export const CUSTOMER_COOKIE = "pk_customer";
const SESSION_TTL_DAYS = 30;

export type CurrentCustomer = {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  companyName: string | null;
  city: string | null;
  address: string | null;
  postalCode: string | null;
};

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** کد پنج‌رقمی؛ randomInt از منبع تصادفی امن رمزنگاری می‌خواند */
export function generateLoginCode(): string {
  return String(randomInt(0, 100_000)).padStart(5, "0");
}

/** درهم کد به همراه شماره — کد یکسانِ دو شماره درهم یکسان نمی‌دهد */
export function hashLoginCode(phone: string, code: string): string {
  return createHash("sha256").update(`${phone}:${code}`).digest("hex");
}

export async function createCustomerSession(customerId: string): Promise<void> {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 864e5);
  const headerList = await headers();

  await db.insert(customerSessions).values({
    customerId,
    tokenHash: hashToken(token),
    expiresAt,
    userAgent: headerList.get("user-agent")?.slice(0, 400) ?? null,
    ip: getClientIp(headerList),
  });

  (await cookies()).set(CUSTOMER_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });

  // پاکسازی تنبل نشست‌های منقضی
  await db.delete(customerSessions).where(lt(customerSessions.expiresAt, new Date()));
}

export async function destroyCustomerSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(CUSTOMER_COOKIE)?.value;
  if (token) await db.delete(customerSessions).where(eq(customerSessions.tokenHash, hashToken(token)));
  cookieStore.delete(CUSTOMER_COOKIE);
}

/** مشتری واردشده؛ با cache() در هر درخواست فقط یک کوئری */
export const getCurrentCustomer = cache(async (): Promise<CurrentCustomer | null> => {
  const token = (await cookies()).get(CUSTOMER_COOKIE)?.value;
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;

  const [row] = await db
    .select({
      id: customers.id,
      fullName: customers.fullName,
      phone: customers.phone,
      email: customers.email,
      companyName: customers.companyName,
      city: customers.city,
      address: customers.address,
      postalCode: customers.postalCode,
      isBlocked: customers.isBlocked,
      expiresAt: customerSessions.expiresAt,
    })
    .from(customerSessions)
    .innerJoin(customers, eq(customers.id, customerSessions.customerId))
    .where(eq(customerSessions.tokenHash, hashToken(token)))
    .limit(1);

  if (!row || row.isBlocked || row.expiresAt.getTime() < Date.now()) return null;

  return {
    id: row.id,
    fullName: row.fullName,
    phone: row.phone,
    email: row.email,
    companyName: row.companyName,
    city: row.city,
    address: row.address,
    postalCode: row.postalCode,
  };
});

/** برای صفحه‌های حساب: بدون ورود، به صفحهٔ ورود با نشانی بازگشت */
export async function requireCustomer(next: string): Promise<CurrentCustomer> {
  const customer = await getCurrentCustomer();
  if (!customer) redirect(`/account/login?next=${encodeURIComponent(next)}`);
  return customer;
}

/** فقط مسیرهای داخلی حساب؛ جلوی هدایت به دامنهٔ بیرونی را می‌گیرد */
export function safeNext(value: unknown): string {
  return typeof value === "string" && /^\/(account|track|products|quote)(\/|\?|$)/.test(value) ? value : "/account";
}
