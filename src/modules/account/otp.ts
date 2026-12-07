/**
 * کد یک‌بارمصرف ورود.
 *
 * فقط هش کد ذخیره می‌شود، پنج دقیقه اعتبار دارد و پنج بار حدس غلط آن را
 * می‌سوزاند. کد پنج رقمی است: کوتاه‌تر از این با پنج حدس هم شانس کمی دارد و
 * بلندتر از این برای تایپ از روی پیامک اذیت می‌کند.
 */
import "server-only";

import { createHash, randomInt, timingSafeEqual } from "node:crypto";

import { and, desc, eq, gt, isNull } from "drizzle-orm";

import { db } from "@/db";
import { customerOtps } from "@/db/schema";
import { otpSmsConfigured, sendOtpSms } from "@/lib/notify";

const CODE_TTL_MS = 5 * 60_000;
const MAX_ATTEMPTS = 5;
export const RESEND_AFTER_SECONDS = 60;
export const OTP_LENGTH = 5;

/**
 * بدون قالب پیامک، کد فقط در لاگ سرور چاپ می‌شود؛ آن هم فقط در توسعه یا وقتی
 * ACCOUNT_OTP_DEBUG=1 صریحاً روشن شده باشد. روی سایت اصلی هیچ‌وقت.
 */
function debugOtp(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.ACCOUNT_OTP_DEBUG === "1";
}

export function otpAvailable(): boolean {
  return otpSmsConfigured() || debugOtp();
}

function hashCode(phone: string, code: string): string {
  return createHash("sha256").update(`${phone}:${code}`).digest("hex");
}

export async function issueOtp(phone: string, ip: string | null): Promise<boolean> {
  const code = String(randomInt(0, 10 ** OTP_LENGTH)).padStart(OTP_LENGTH, "0");

  // کد قبلی این شماره باطل می‌شود تا فقط آخرین پیامک معتبر باشد
  await db
    .update(customerOtps)
    .set({ consumedAt: new Date() })
    .where(and(eq(customerOtps.phone, phone), isNull(customerOtps.consumedAt)));

  await db.insert(customerOtps).values({
    phone,
    codeHash: hashCode(phone, code),
    expiresAt: new Date(Date.now() + CODE_TTL_MS),
    ip,
  });

  if (otpSmsConfigured()) return sendOtpSms(phone, code);
  if (debugOtp()) {
    console.info(`[account] کد ورود ${phone}: ${code}`);
    return true;
  }
  return false;
}

export type OtpCheck = "ok" | "wrong" | "expired" | "locked";

export async function checkOtp(phone: string, code: string): Promise<OtpCheck> {
  const [row] = await db
    .select()
    .from(customerOtps)
    .where(
      and(
        eq(customerOtps.phone, phone),
        isNull(customerOtps.consumedAt),
        gt(customerOtps.expiresAt, new Date()),
      ),
    )
    .orderBy(desc(customerOtps.createdAt))
    .limit(1);

  if (!row) return "expired";
  if (row.attempts >= MAX_ATTEMPTS) return "locked";

  const expected = Buffer.from(row.codeHash);
  const actual = Buffer.from(hashCode(phone, code));
  const match = expected.length === actual.length && timingSafeEqual(expected, actual);

  if (!match) {
    const attempts = row.attempts + 1;
    await db
      .update(customerOtps)
      .set({ attempts, consumedAt: attempts >= MAX_ATTEMPTS ? new Date() : null })
      .where(eq(customerOtps.id, row.id));
    return attempts >= MAX_ATTEMPTS ? "locked" : "wrong";
  }

  await db.update(customerOtps).set({ consumedAt: new Date() }).where(eq(customerOtps.id, row.id));
  return "ok";
}
