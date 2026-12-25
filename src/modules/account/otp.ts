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
import { otpEmailConfigured, otpSmsConfigured, sendOtpEmail, sendOtpSms } from "@/lib/notify";

const CODE_TTL_MS = 5 * 60_000;
const MAX_ATTEMPTS = 5;
export const RESEND_AFTER_SECONDS = 60;
export const OTP_LENGTH = 5;

/**
 * بدون قالب پیامک، حساب با رمز ساخته می‌شود (signup در actions.ts)؛ در توسعه هم همین‌طور تا
 * رفتارش با سایت اصلی یکی باشد. با ACCOUNT_OTP_DEBUG=1 کد در لاگ سرور چاپ می‌شود؛ روی سایت اصلی هیچ‌وقت.
 */
function debugOtp(): boolean {
  return process.env.ACCOUNT_OTP_DEBUG === "1";
}

export function otpAvailable(): boolean {
  return otpSmsConfigured() || otpEmailConfigured() || debugOtp();
}

function hashCode(identifier: string, code: string): string {
  return createHash("sha256").update(`${identifier}:${code}`).digest("hex");
}

export async function issueOtp(identifier: string, ip: string | null): Promise<boolean> {
  const code = String(randomInt(0, 10 ** OTP_LENGTH)).padStart(OTP_LENGTH, "0");

  // کد قبلی این شماره باطل می‌شود تا فقط آخرین پیامک معتبر باشد
  await db
    .update(customerOtps)
    .set({ consumedAt: new Date() })
    .where(and(eq(customerOtps.phone, identifier), isNull(customerOtps.consumedAt)));

  await db.insert(customerOtps).values({
    phone: identifier,
    codeHash: hashCode(identifier, code),
    expiresAt: new Date(Date.now() + CODE_TTL_MS),
    ip,
  });

  if (/^09\d{9}$/.test(identifier) && otpSmsConfigured()) return sendOtpSms(identifier, code);
  if (identifier.includes("@") && otpEmailConfigured()) return sendOtpEmail(identifier, code);
  if (debugOtp()) {
    console.info(`[account] کد ورود ${identifier}: ${code}`);
    return true;
  }
  return false;
}

export type OtpCheck = "ok" | "wrong" | "expired" | "locked";

export async function checkOtp(identifier: string, code: string): Promise<OtpCheck> {
  const [row] = await db
    .select()
    .from(customerOtps)
    .where(
      and(
        eq(customerOtps.phone, identifier),
        isNull(customerOtps.consumedAt),
        gt(customerOtps.expiresAt, new Date()),
      ),
    )
    .orderBy(desc(customerOtps.createdAt))
    .limit(1);

  if (!row) return "expired";
  if (row.attempts >= MAX_ATTEMPTS) return "locked";

  const expected = Buffer.from(row.codeHash);
  const actual = Buffer.from(hashCode(identifier, code));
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
