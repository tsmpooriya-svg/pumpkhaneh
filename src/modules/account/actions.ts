"use server";

/**
 * =============================================================================
 *  حساب کاربری مشتری — ورود با کد پیامکی، خروج، ویرایش پروفایل
 * =============================================================================
 */

import { and, desc, eq, gt, isNull } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { db } from "@/db";
import { customerOtps, customers } from "@/db/schema";
import { getClientIp, safeEqual } from "@/lib/auth";
import {
  createCustomerSession,
  destroyCustomerSession,
  generateLoginCode,
  getCurrentCustomer,
  hashLoginCode,
  safeNext,
} from "@/lib/customer-auth";
import { loginSmsConfigured, sendLoginCode } from "@/lib/notify";
import { RATE_LIMITS, rateLimit } from "@/lib/rate-limit";
import { normalizePhone, toEnDigits, toFaDigits } from "@/lib/utils";
import { customerProfileSchema, toFieldErrors, type FieldErrors } from "@/lib/validation";

/** عمر هر کد و فاصلهٔ لازم تا درخواست دوباره */
const CODE_TTL_MS = 3 * 60_000;
const RESEND_AFTER_S = 60;
const MAX_ATTEMPTS = 5;

export type LoginState = {
  step: "phone" | "code";
  phone?: string;
  message?: string;
  error?: string;
  /** ثانیه تا امکان ارسال دوباره */
  resendIn?: number;
  /** فقط محیط توسعه: کد در لاگ سرور است */
  devHint?: boolean;
};

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim().slice(0, 64) : "";
}

function minutes(seconds: number): string {
  return toFaDigits(Math.max(1, Math.ceil(seconds / 60)));
}

/* -------------------------------------------------------------------------- */
/*  مرحلهٔ ۱: درخواست کد                                                       */
/* -------------------------------------------------------------------------- */

export async function requestLoginCode(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const phone = normalizePhone(text(formData, "phone"));
  if (!/^09\d{9}$/.test(phone)) {
    return { step: "phone", phone, error: "شمارهٔ موبایل درست نیست. مثل ۰۹۱۲۱۲۳۴۵۶۷ بنویسید." };
  }

  const production = process.env.NODE_ENV === "production";
  if (production && !loginSmsConfigured()) {
    return { step: "phone", phone, error: "ورود با پیامک هنوز راه‌اندازی نشده. لطفاً بعداً امتحان کنید یا با ما تماس بگیرید." };
  }

  // درخواست تکراری پیش از پایان فاصلهٔ ارسال دوباره: همان مرحلهٔ کد، بدون پیامک تازه
  const [recent] = await db
    .select({ createdAt: customerOtps.createdAt })
    .from(customerOtps)
    .where(eq(customerOtps.phone, phone))
    .orderBy(desc(customerOtps.createdAt))
    .limit(1);
  const since = recent ? (Date.now() - recent.createdAt.getTime()) / 1000 : Infinity;
  if (since < RESEND_AFTER_S) {
    return { step: "code", phone, resendIn: Math.ceil(RESEND_AFTER_S - since), message: "کد قبلاً فرستاده شده." };
  }

  const ip = getClientIp(await headers()) ?? "unknown";
  const byIp = rateLimit(`login:code:ip:${ip}`, RATE_LIMITS.loginCodeIp);
  const byPhone = byIp.success ? rateLimit(`login:code:phone:${phone}`, RATE_LIMITS.loginCodePhone) : byIp;
  if (!byIp.success || !byPhone.success) {
    const wait = Math.max(byIp.retryAfterSeconds, byPhone.retryAfterSeconds);
    return { step: "phone", phone, error: `درخواست کد زیاد شد. ${minutes(wait)} دقیقهٔ دیگه دوباره امتحان کنید.` };
  }

  /*
    آزمون‌های e2e پیامک را نمی‌بینند؛ با E2E_LOGIN_CODE کد ثابت می‌گیرند. فقط
    بیرون از production و فقط وقتی پیامک تنظیم نیست — روی سایت واقعی هرگز اثر ندارد.
  */
  const fixed = process.env.E2E_LOGIN_CODE ?? "";
  const code = !production && !loginSmsConfigured() && /^\d{5}$/.test(fixed) ? fixed : generateLoginCode();
  await db.insert(customerOtps).values({
    phone,
    codeHash: hashLoginCode(phone, code),
    expiresAt: new Date(Date.now() + CODE_TTL_MS),
    ip,
  });

  if (loginSmsConfigured()) {
    const sent = await sendLoginCode(phone, code);
    if (!sent) {
      return { step: "phone", phone, error: "فرستادن پیامک انجام نشد. چند لحظهٔ دیگه دوباره امتحان کنید." };
    }
    return { step: "code", phone, resendIn: RESEND_AFTER_S, message: "کد ورود براتون پیامک شد." };
  }

  // فقط توسعه: پیامک تنظیم نیست، کد در لاگ سرور چاپ می‌شود
  console.info(`[account] کد ورود ${phone}: ${code}`);
  return { step: "code", phone, resendIn: RESEND_AFTER_S, devHint: true, message: "کد ورود ساخته شد." };
}

/* -------------------------------------------------------------------------- */
/*  مرحلهٔ ۲: بررسی کد و ورود                                                   */
/* -------------------------------------------------------------------------- */

export async function verifyLoginCode(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const phone = normalizePhone(text(formData, "phone"));
  const code = toEnDigits(text(formData, "code")).replace(/\D/g, "");
  const next = safeNext(formData.get("next"));

  if (!/^09\d{9}$/.test(phone)) return { step: "phone", error: "دوباره شمارهٔ موبایل رو وارد کنید." };
  if (code.length !== 5) return { step: "code", phone, error: "کد پنج‌رقمی رو کامل وارد کنید." };

  const ip = getClientIp(await headers()) ?? "unknown";
  const limit = rateLimit(`login:verify:ip:${ip}`, RATE_LIMITS.loginVerifyIp);
  if (!limit.success) {
    return { step: "code", phone, error: `تلاش‌ها زیاد شد. ${minutes(limit.retryAfterSeconds)} دقیقهٔ دیگه امتحان کنید.` };
  }

  const [otp] = await db
    .select()
    .from(customerOtps)
    .where(and(eq(customerOtps.phone, phone), isNull(customerOtps.consumedAt), gt(customerOtps.expiresAt, new Date())))
    .orderBy(desc(customerOtps.createdAt))
    .limit(1);

  if (!otp || otp.attempts >= MAX_ATTEMPTS) {
    return { step: "code", phone, resendIn: 0, error: "این کد منقضی شده. یه کد تازه بگیرید." };
  }

  if (!safeEqual(otp.codeHash, hashLoginCode(phone, code))) {
    const attempts = otp.attempts + 1;
    await db.update(customerOtps).set({ attempts }).where(eq(customerOtps.id, otp.id));
    const left = MAX_ATTEMPTS - attempts;
    return {
      step: "code",
      phone,
      error: left > 0 ? `کد درست نیست. ${toFaDigits(left)} بار دیگه می‌تونید امتحان کنید.` : "کد درست نیست. یه کد تازه بگیرید.",
      ...(left > 0 ? {} : { resendIn: 0 }),
    };
  }

  // مصرف شرطی: دو درخواست هم‌زمان با یک کد فقط یک نشست می‌سازند
  const [consumed] = await db
    .update(customerOtps)
    .set({ consumedAt: new Date() })
    .where(and(eq(customerOtps.id, otp.id), isNull(customerOtps.consumedAt)))
    .returning({ id: customerOtps.id });
  if (!consumed) return { step: "code", phone, error: "این کد قبلاً استفاده شده. یه کد تازه بگیرید.", resendIn: 0 };

  /*
    مشتری با همین شماره ممکن است از فرم استعلام وجود داشته باشد؛ همان رکورد
    حساب او می‌شود. اگر نه، رکورد تازه با شماره به‌جای نام ساخته می‌شود و صفحهٔ
    حساب از او می‌خواهد نامش را کامل کند.
  */
  const [customer] = await db
    .insert(customers)
    .values({ fullName: phone, phone, lastLoginAt: new Date() })
    .onConflictDoUpdate({ target: customers.phone, set: { lastLoginAt: new Date(), updatedAt: new Date() } })
    .returning({ id: customers.id, isBlocked: customers.isBlocked });

  if (!customer || customer.isBlocked) {
    return { step: "phone", error: "ورود به این حساب ممکن نیست. لطفاً با ما تماس بگیرید." };
  }

  await createCustomerSession(customer.id);
  redirect(next);
}

/** هر دو مرحله از یک فرم‌ـحالت: فیلد intent تعیین می‌کند کدام */
export async function loginAction(prev: LoginState, formData: FormData): Promise<LoginState> {
  return formData.get("intent") === "verify" ? verifyLoginCode(prev, formData) : requestLoginCode(prev, formData);
}

/* -------------------------------------------------------------------------- */

export async function logoutCustomer(): Promise<void> {
  await destroyCustomerSession();
  redirect("/");
}

export type ProfileState = {
  status: "idle" | "success" | "error";
  message?: string;
  errors?: FieldErrors;
};

export async function updateCustomerProfile(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const customer = await getCurrentCustomer();
  if (!customer) redirect("/account/login?next=/account/profile");

  const optional = (key: string) => {
    const value = formData.get(key);
    return typeof value === "string" && value.trim() !== "" ? value : undefined;
  };

  const parsed = customerProfileSchema.safeParse({
    fullName: formData.get("fullName") ?? "",
    email: optional("email"),
    companyName: optional("companyName"),
    city: optional("city"),
    address: optional("address"),
    postalCode: optional("postalCode"),
  });

  if (!parsed.success) {
    return { status: "error", message: "لطفاً خطاهای فرم رو درست کنید.", errors: toFieldErrors(parsed.error) };
  }

  const input = parsed.data;
  await db
    .update(customers)
    .set({
      fullName: input.fullName,
      email: input.email ?? null,
      companyName: input.companyName ?? null,
      city: input.city ?? null,
      address: input.address ?? null,
      postalCode: input.postalCode || null,
      type: input.companyName ? "COMPANY" : "INDIVIDUAL",
      updatedAt: new Date(),
    })
    .where(eq(customers.id, customer.id));

  return { status: "success", message: "اطلاعاتتون ذخیره شد." };
}
