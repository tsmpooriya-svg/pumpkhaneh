/**
 * =============================================================================
 *  نشست حساب مشتری
 * =============================================================================
 *  همان الگوی پنل مدیریت (توکن مبهم + هش در پایگاه داده) ولی با کوکی و جدول
 *  جدا. اگر مشترک بودند، خروج یکی دیگری را هم می‌بست و نقش‌ها قاطی می‌شد.
 * =============================================================================
 */
import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";

import { and, eq, gt, lt } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { db } from "@/db";
import { customerSessions, customers } from "@/db/schema";
import { getClientIp } from "@/lib/auth";

export const CUSTOMER_COOKIE = "pk_customer";
const SESSION_TTL_DAYS = 60;

export type CurrentCustomer = {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  companyName: string | null;
  city: string | null;
  hasPassword: boolean;
  googleEmail: string | null;
  hasGoogle: boolean;
  /** شماره با پیامک تأیید شده؛ بدون آن سفارش‌های مهمان این شماره نشان داده نمی‌شوند */
  phoneVerified: boolean;
};

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createCustomerSession(customerId: string): Promise<void> {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
  const headerList = await headers();

  await db.insert(customerSessions).values({
    customerId,
    tokenHash: hashToken(token),
    expiresAt,
    userAgent: headerList.get("user-agent")?.slice(0, 400) ?? null,
    ip: getClientIp(headerList),
  });
  await db
    .update(customers)
    .set({ lastLoginAt: new Date(), failedLoginCount: 0, lockedUntil: null })
    .where(eq(customers.id, customerId));

  const cookieStore = await cookies();
  cookieStore.set(CUSTOMER_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });

  await db.delete(customerSessions).where(lt(customerSessions.expiresAt, new Date()));
}

export async function destroyCustomerSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(CUSTOMER_COOKIE)?.value;
  if (token) {
    await db.delete(customerSessions).where(eq(customerSessions.tokenHash, hashToken(token)));
  }
  cookieStore.delete(CUSTOMER_COOKIE);
}

/** خروج از همهٔ دستگاه‌ها به جز همین یکی */
export async function destroyOtherCustomerSessions(customerId: string): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(CUSTOMER_COOKIE)?.value;
  const rows = await db
    .select({ id: customerSessions.id, tokenHash: customerSessions.tokenHash })
    .from(customerSessions)
    .where(eq(customerSessions.customerId, customerId));
  const current = token ? hashToken(token) : null;
  for (const row of rows) {
    if (row.tokenHash !== current) {
      await db.delete(customerSessions).where(eq(customerSessions.id, row.id));
    }
  }
}

export const getCurrentCustomer = cache(async (): Promise<CurrentCustomer | null> => {
  const cookieStore = await cookies();
  const token = cookieStore.get(CUSTOMER_COOKIE)?.value;
  if (!token) return null;

  const [row] = await db
    .select({
      id: customers.id,
      fullName: customers.fullName,
      phone: customers.phone,
      email: customers.email,
      companyName: customers.companyName,
      city: customers.city,
      passwordHash: customers.passwordHash,
      googleEmail: customers.googleEmail,
      googleSub: customers.googleSub,
      isBlocked: customers.isBlocked,
      phoneVerifiedAt: customers.phoneVerifiedAt,
    })
    .from(customerSessions)
    .innerJoin(customers, eq(customerSessions.customerId, customers.id))
    .where(
      and(eq(customerSessions.tokenHash, hashToken(token)), gt(customerSessions.expiresAt, new Date())),
    )
    .limit(1);

  if (!row || row.isBlocked) return null;
  return {
    id: row.id,
    fullName: row.fullName,
    phone: row.phone,
    email: row.email,
    companyName: row.companyName,
    city: row.city,
    googleEmail: row.googleEmail,
    hasPassword: Boolean(row.passwordHash),
    hasGoogle: Boolean(row.googleSub),
    phoneVerified: Boolean(row.phoneVerifiedAt),
  };
});

/** برای صفحه‌های حساب: بدون نشست، به صفحهٔ ورود با مسیر بازگشت */
export async function requireCustomerPage(next = "/account"): Promise<CurrentCustomer> {
  const customer = await getCurrentCustomer();
  if (!customer) redirect(`/account/login?next=${encodeURIComponent(next)}`);
  return customer;
}

export async function requireCustomer(): Promise<CurrentCustomer> {
  const customer = await getCurrentCustomer();
  if (!customer) throw new Error("برای این کار اول وارد حسابتون بشید.");
  return customer;
}

/** فقط مسیرهای داخلی خود سایت؛ جلوی redirect باز را می‌گیرد */
export function safeNext(value: unknown): string {
  if (typeof value !== "string") return "/account";
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return "/account";
  return value.slice(0, 200);
}
