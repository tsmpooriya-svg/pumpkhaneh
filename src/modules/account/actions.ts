"use server";

/**
 * =============================================================================
 *  حساب مشتری — Server Actions
 * =============================================================================
 *  ورود با کد پیامکی (که حساب را هم می‌سازد)، ورود با رمز، پروفایل، رمز،
 *  آدرس‌ها و خروج. ورود با گوگل در route های /api/account/google است.
 * =============================================================================
 */

import { and, eq, isNotNull, ne, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/db";
import { customerAddresses, customerSessions, customers } from "@/db/schema";
import { getClientIp, hashPassword, verifyPassword } from "@/lib/auth";
import { RATE_LIMITS, rateLimit } from "@/lib/rate-limit";
import { normalizePhone, toEnDigits, toFaDigits } from "@/lib/utils";
import { toFieldErrors, type FieldErrors } from "@/lib/validation";

import { clearPendingGoogle, readPendingGoogle } from "./google";
import { OTP_LENGTH, RESEND_AFTER_SECONDS, checkOtp, issueOtp, otpAvailable } from "./otp";
import {
  createCustomerSession,
  destroyCustomerSession,
  destroyOtherCustomerSessions,
  requireCustomer,
  safeNext,
} from "./session";

const MAX_FAILURES = 10;
let dummyHash: Promise<string> | null = null;
const LOCK_MINUTES = 15;

const mobileSchema = z
  .string({ error: "شماره موبایل رو وارد کنید." })
  .trim()
  .transform(normalizePhone)
  .refine((v) => /^09\d{9}$/.test(v), "شماره موبایل درست نیست (مثال: ۰۹۱۲۱۲۳۴۵۶۷)");

async function clientIp(): Promise<string> {
  return getClientIp(await headers()) ?? "unknown";
}

const emailSchema = z.string().trim().toLowerCase().email("ایمیل معتبر نیست.");
type Identifier = { value: string; kind: "phone" | "email" };

function parseIdentifier(value: unknown): { data?: Identifier; error?: string } {
  const raw = String(value ?? "").trim();
  if (!raw) return { error: "ایمیل یا شماره موبایل را وارد کنید." };
  if (raw.includes("@")) {
    const parsed = emailSchema.safeParse(raw);
    return parsed.success ? { data: { value: parsed.data, kind: "email" } } : { error: parsed.error.issues[0]?.message };
  }
  const parsed = mobileSchema.safeParse(raw);
  return parsed.success ? { data: { value: parsed.data, kind: "phone" } } : { error: parsed.error.issues[0]?.message };
}

async function findCustomer(identifier: Identifier) {
  const [customer] = await db
    .select()
    .from(customers)
    .where(identifier.kind === "email" ? eq(customers.email, identifier.value) : eq(customers.phone, identifier.value))
    // ایمیل را مهمان هم می‌تواند در سفارش بنویسد؛ حسابی که رمز دارد جلوتر است
    .orderBy(sql`${customers.passwordHash} is null`)
    .limit(1);
  return customer;
}

const minutes = (seconds: number) => toFaDigits(Math.max(1, Math.ceil(seconds / 60)));

/* -------------------------------------------------------------------------- */
/*  ورود با کد پیامکی                                                          */
/* -------------------------------------------------------------------------- */

export type LoginState = {
  step: "phone" | "code" | "password" | "signup";
  identifier?: string;
  kind?: "phone" | "email";
  phone?: string;
  message?: string;
  error?: string;
  resendIn?: number;
  errors?: FieldErrors;
};

export async function requestCode(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = parseIdentifier(formData.get("identifier") ?? formData.get("phone"));
  if (!parsed.data) return { step: "phone", error: parsed.error };
  const identifier = parsed.data;
  const customer = await findCustomer(identifier);
  const forceCode = formData.get("forceCode") === "1";

  if (customer?.passwordHash && !forceCode) {
    return {
      step: "password",
      identifier: identifier.value,
      kind: identifier.kind,
      message: `برای ورود با ${identifier.kind === "email" ? "ایمیل" : "شماره موبایل"} رمز حسابتان را وارد کنید.`,
    };
  }

  // پیامک وصل نیست: حساب با رمز ساخته می‌شود
  if (!otpAvailable()) return { step: "signup", identifier: identifier.value, kind: identifier.kind };

  const ip = await clientIp();
  const byIp = rateLimit(`otp:ip:${ip}`, RATE_LIMITS.otpIp);
  const byIdentifier = rateLimit(`otp:${identifier.kind}:${identifier.value}`, RATE_LIMITS.otpPhone);
  if (!byIp.success || !byIdentifier.success) {
    const wait = Math.max(byIp.retryAfterSeconds, byIdentifier.retryAfterSeconds);
    return {
      step: "phone",
      identifier: identifier.value,
      kind: identifier.kind,
      error: `چند بار پشت هم کد خواستید. ${minutes(wait)} دقیقهٔ دیگه دوباره امتحان کنید.`,
    };
  }

  const sent = await issueOtp(identifier.value, ip);
  if (!sent) {
    return {
      step: "phone",
      identifier: identifier.value,
      kind: identifier.kind,
      error: identifier.kind === "email" ? "ایمیل کد ارسال نشد. چند دقیقهٔ دیگر دوباره امتحان کنید." : "پیامک فرستاده نشد. چند دقیقهٔ دیگر دوباره امتحان کنید.",
    };
  }

  return {
    step: "code",
    identifier: identifier.value,
    kind: identifier.kind,
    message: identifier.kind === "email"
      ? `کد ${toFaDigits(OTP_LENGTH)} رقمی به ایمیل ${identifier.value} ارسال شد.`
      : `کد ${toFaDigits(OTP_LENGTH)} رقمی به ${toFaDigits(identifier.value)} پیامک شد.`,
    resendIn: RESEND_AFTER_SECONDS,
  };
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
async function requestCodeLegacy(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = mobileSchema.safeParse(formData.get("phone"));
  if (!parsed.success) {
    return { step: "phone", error: parsed.error.issues[0]?.message };
  }
  const phone = parsed.data;

  if (!otpAvailable()) {
    return {
      step: "password",
      phone,
      error: "ارسال کد پیامکی فعلاً روشن نیست. اگه قبلاً رمز گذاشتید، با رمز وارد بشید.",
    };
  }

  const ip = await clientIp();
  const byIp = rateLimit(`otp:ip:${ip}`, RATE_LIMITS.otpIp);
  const byPhone = rateLimit(`otp:phone:${phone}`, RATE_LIMITS.otpPhone);
  if (!byIp.success || !byPhone.success) {
    const wait = Math.max(byIp.retryAfterSeconds, byPhone.retryAfterSeconds);
    return {
      step: "phone",
      phone,
      error: `چند بار پشت هم کد خواستید. ${minutes(wait)} دقیقهٔ دیگه دوباره امتحان کنید.`,
    };
  }

  const sent = await issueOtp(phone, ip);
  if (!sent) {
    return {
      step: "phone",
      phone,
      error: "پیامک فرستاده نشد. چند دقیقهٔ دیگه دوباره امتحان کنید یا با رمز وارد بشید.",
    };
  }

  return {
    step: "code",
    phone,
    message: `کد ${toFaDigits(OTP_LENGTH)} رقمی به ${toFaDigits(phone)} پیامک شد.`,
    resendIn: RESEND_AFTER_SECONDS,
  };
}

export async function verifyCode(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = parseIdentifier(formData.get("identifier") ?? formData.get("phone"));
  if (!parsed.data) return { step: "phone", error: parsed.error };
  const identifier = parsed.data;
  const code = toEnDigits(String(formData.get("code") ?? "")).replace(/\D/g, "");
  const state = (error?: string): LoginState => ({ step: "code", identifier: identifier.value, kind: identifier.kind, error });

  if (code.length !== OTP_LENGTH) return state(`کد ${toFaDigits(OTP_LENGTH)} رقمی رو کامل وارد کنید.`);

  const ip = await clientIp();
  const limit = rateLimit(`account:login:${ip}`, RATE_LIMITS.accountLogin);
  if (!limit.success) return state(`تعداد تلاش‌ها زیاد شد. ${minutes(limit.retryAfterSeconds)} دقیقهٔ دیگه دوباره امتحان کنید.`);

  const result = await checkOtp(identifier.value, code);
  if (result === "wrong") return state("کد درست نیست. لطفاً دوباره بررسیش کنید.");
  if (result === "expired") return { ...state("این کد منقضی شده. یه کد تازه بگیرید."), resendIn: 0 };
  if (result === "locked") return { ...state("چند بار کد اشتباه زده شد. یه کد تازه بگیرید."), resendIn: 0 };

  const now = new Date();
  const existing = await findCustomer(identifier);
  /*
    حسابی که با رمز و بدون پیامک ساخته شده شاید مال صاحب این شماره نباشد. اولین باری که شماره
    واقعاً تأیید می‌شود، رمز و ورودهای قبلی باطل می‌شوند تا سازندهٔ قبلی دیگر داخل حساب نماند.
  */
  const claimed = identifier.kind === "phone" && existing && !existing.phoneVerifiedAt;
  if (claimed) await db.delete(customerSessions).where(eq(customerSessions.customerId, existing.id));
  const [customer] = existing
    ? await db.update(customers).set({ phoneVerifiedAt: identifier.kind === "phone" ? now : existing.phoneVerifiedAt, ...(claimed && { passwordHash: null }), updatedAt: now }).where(eq(customers.id, existing.id)).returning()
    : identifier.kind === "phone"
      ? await db.insert(customers).values({ fullName: "", phone: identifier.value, phoneVerifiedAt: now }).returning()
      : [];

  if (!customer || customer.isBlocked) return { step: "phone", identifier: identifier.value, kind: identifier.kind, error: "این حساب پیدا نشد یا بسته شده. لطفاً با ما تماس بگیرید." };

  await linkPendingGoogle(customer.id, customer.fullName, customer.email);
  await createCustomerSession(customer.id);
  const next = safeNext(formData.get("next"));
  redirect(customer.fullName ? next : `/account/profile?welcome=1&next=${encodeURIComponent(next)}`);
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
async function verifyCodeLegacy(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const phoneParsed = mobileSchema.safeParse(formData.get("phone"));
  if (!phoneParsed.success) return { step: "phone", error: phoneParsed.error.issues[0]?.message };
  const phone = phoneParsed.data;
  const code = toEnDigits(String(formData.get("code") ?? "")).replace(/\D/g, "");

  if (code.length !== OTP_LENGTH) {
    return { step: "code", phone, error: `کد ${toFaDigits(OTP_LENGTH)} رقمی رو کامل وارد کنید.` };
  }

  const ip = await clientIp();
  const limit = rateLimit(`account:login:${ip}`, RATE_LIMITS.accountLogin);
  if (!limit.success) {
    return { step: "code", phone, error: `تعداد تلاش‌ها زیاد شد. ${minutes(limit.retryAfterSeconds)} دقیقهٔ دیگه دوباره امتحان کنید.` };
  }

  const result = await checkOtp(phone, code);
  if (result === "wrong") return { step: "code", phone, error: "کد درست نیست. لطفاً دوباره بررسیش کنید." };
  if (result === "expired") {
    return { step: "code", phone, error: "این کد منقضی شده. یه کد تازه بگیرید.", resendIn: 0 };
  }
  if (result === "locked") {
    return { step: "code", phone, error: "چند بار کد اشتباه زده شد. یه کد تازه بگیرید.", resendIn: 0 };
  }

  /* شماره تأیید شد: ردیف مشتری همین شماره، یا یک ردیف تازه */
  const now = new Date();
  const [customer] = await db
    .insert(customers)
    .values({ fullName: "", phone, phoneVerifiedAt: now })
    .onConflictDoUpdate({ target: customers.phone, set: { phoneVerifiedAt: now, updatedAt: now } })
    .returning();

  if (!customer || customer.isBlocked) {
    return { step: "phone", error: "این حساب بسته شده. لطفاً با ما تماس بگیرید." };
  }

  await linkPendingGoogle(customer.id, customer.fullName, customer.email);
  await createCustomerSession(customer.id);

  const next = safeNext(formData.get("next"));
  redirect(customer.fullName ? next : `/account/profile?welcome=1&next=${encodeURIComponent(next)}`);
}

/** اگر کسی از مسیر گوگل آمده، حالا که شماره‌اش تأیید شد گوگل را به همین حساب وصل می‌کنیم */
async function linkPendingGoogle(customerId: string, fullName: string, email: string | null) {
  const pending = await readPendingGoogle();
  if (!pending) return;
  await clearPendingGoogle();

  const [taken] = await db
    .select({ id: customers.id })
    .from(customers)
    .where(and(eq(customers.googleSub, pending.sub), ne(customers.id, customerId)))
    .limit(1);
  if (taken) return;

  await db
    .update(customers)
    .set({
      googleSub: pending.sub,
      googleEmail: pending.email,
      fullName: fullName || pending.name || "",
      email: email ?? pending.email,
      updatedAt: new Date(),
    })
    .where(eq(customers.id, customerId));
}

/* -------------------------------------------------------------------------- */
/*  ورود با رمز                                                                */
/* -------------------------------------------------------------------------- */

export async function passwordLogin(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = parseIdentifier(formData.get("identifier") ?? formData.get("phone"));
  if (!parsed.data) return { step: "password", error: parsed.error };
  const identifier = parsed.data;
  const password = String(formData.get("password") ?? "");
  const fail = (error: string): LoginState => ({ step: "password", identifier: identifier.value, kind: identifier.kind, error });

  const ip = await clientIp();
  const limit = rateLimit(`account:login:${ip}`, RATE_LIMITS.accountLogin);
  if (!limit.success) return fail(`تعداد تلاش‌ها زیاد شد. ${minutes(limit.retryAfterSeconds)} دقیقهٔ دیگه دوباره امتحان کنید.`);

  const customer = await findCustomer(identifier);
  const wrong = otpAvailable() ? "ایمیل یا شماره یا رمز درست نیست. اگه رمز یادتون رفته، با کد تأیید وارد بشید." : "ایمیل یا شماره یا رمز درست نیست.";
  if (!customer?.passwordHash) {
    dummyHash ??= hashPassword("pumpkhaneh-timing-guard");
    await verifyPassword(password, await dummyHash);
    return fail(wrong);
  }
  if (customer.isBlocked) return fail("این حساب بسته شده. لطفاً با ما تماس بگیرید.");
  if (customer.lockedUntil && customer.lockedUntil > new Date()) return fail("چند بار رمز اشتباه زده شد. یه ربع دیگه امتحان کنید.");

  if (!(await verifyPassword(password, customer.passwordHash))) {
    const failures = customer.failedLoginCount + 1;
    await db.update(customers).set({ failedLoginCount: failures, lockedUntil: failures >= MAX_FAILURES ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null }).where(eq(customers.id, customer.id));
    return fail(wrong);
  }

  await createCustomerSession(customer.id);
  redirect(safeNext(formData.get("next")));
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
async function passwordLoginLegacy(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const phoneParsed = mobileSchema.safeParse(formData.get("phone"));
  if (!phoneParsed.success) return { step: "password", error: phoneParsed.error.issues[0]?.message };
  const phone = phoneParsed.data;
  const password = String(formData.get("password") ?? "");
  const fail = (error: string): LoginState => ({ step: "password", phone, error });

  const ip = await clientIp();
  const limit = rateLimit(`account:login:${ip}`, RATE_LIMITS.accountLogin);
  if (!limit.success) return fail(`تعداد تلاش‌ها زیاد شد. ${minutes(limit.retryAfterSeconds)} دقیقهٔ دیگه دوباره امتحان کنید.`);

  const [customer] = await db.select().from(customers).where(eq(customers.phone, phone)).limit(1);
  const wrong = "شماره یا رمز درست نیست. اگه رمز ندارید یا یادتون رفته، با کد پیامکی وارد بشید.";

  if (!customer?.passwordHash || !customer.phoneVerifiedAt) {
    // زمان پاسخ را به حالت رمز اشتباه نزدیک نگه می‌داریم تا وجود حساب لو نرود
    dummyHash ??= hashPassword("pumpkhaneh-timing-guard");
    await verifyPassword(password, await dummyHash);
    return fail(wrong);
  }
  if (customer.isBlocked) return fail("این حساب بسته شده. لطفاً با ما تماس بگیرید.");
  if (customer.lockedUntil && customer.lockedUntil > new Date()) {
    return fail("چند بار رمز اشتباه زده شد. با کد پیامکی وارد بشید یا یه ربع دیگه امتحان کنید.");
  }

  if (!(await verifyPassword(password, customer.passwordHash))) {
    const failures = customer.failedLoginCount + 1;
    await db
      .update(customers)
      .set({
        failedLoginCount: failures,
        lockedUntil: failures >= MAX_FAILURES ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null,
      })
      .where(eq(customers.id, customer.id));
    return fail(wrong);
  }

  await createCustomerSession(customer.id);
  redirect(safeNext(formData.get("next")));
}

/* -------------------------------------------------------------------------- */
/*  ساخت حساب با رمز (تا وقتی سرویس پیامک وصل نشده)                            */
/* -------------------------------------------------------------------------- */

const signupSchema = z.object({
  fullName: z.string().trim().min(3, "اسم و فامیلتون رو بنویسید.").max(160),
  phone: mobileSchema,
  email: z.union([z.literal("").transform(() => null), emailSchema]),
  password: z.string().min(8, "رمز حداقل ۸ حرف باشه.").max(200),
});

export async function signup(_prev: LoginState, formData: FormData): Promise<LoginState> {
  if (otpAvailable()) return { step: "phone" };
  const text = (key: string) => String(formData.get(key) ?? "");
  const state = (rest: Partial<LoginState>): LoginState => ({ step: "signup", identifier: text("identifier"), ...rest });

  const limit = rateLimit(`account:login:${await clientIp()}`, RATE_LIMITS.accountLogin);
  if (!limit.success) return state({ error: `تعداد تلاش‌ها زیاد شد. ${minutes(limit.retryAfterSeconds)} دقیقهٔ دیگه دوباره امتحان کنید.` });

  const parsed = signupSchema.safeParse({ fullName: text("fullName"), phone: text("phone"), email: text("email").trim(), password: text("password") });
  if (!parsed.success) return state({ errors: toFieldErrors(parsed.error) });
  const { fullName, phone, email, password } = parsed.data;

  if (email) {
    const [taken] = await db.select({ id: customers.id }).from(customers).where(and(eq(customers.email, email), isNotNull(customers.passwordHash), ne(customers.phone, phone))).limit(1);
    if (taken) return state({ errors: { email: "با این ایمیل قبلاً حساب ساخته شده. با همون وارد بشید." } });
  }

  const passwordHash = await hashPassword(password);
  /*
    ردیف مهمان (کسی که قبلاً بدون حساب سفارش داده) به حساب تبدیل می‌شود، ولی چیزی از اطلاعات
    قبلی‌اش به صاحب تازه نشان داده نمی‌شود؛ شماره هنوز تأیید نشده. ردیفی که رمز، گوگل یا شمارهٔ
    تأییدشده دارد صاحب دارد و دست نمی‌خورد. شرط در خود UPDATE است تا دو درخواست هم‌زمان رد نشوند.
  */
  const [customer] = await db
    .insert(customers)
    .values({ fullName, phone, email, passwordHash })
    .onConflictDoUpdate({
      target: customers.phone,
      set: { fullName, email, passwordHash, companyName: null, city: null, type: "INDIVIDUAL", updatedAt: new Date() },
      setWhere: sql`${customers.passwordHash} is null and ${customers.googleSub} is null and ${customers.phoneVerifiedAt} is null and not ${customers.isBlocked}`,
    })
    .returning({ id: customers.id });
  if (!customer) return state({ errors: { phone: "با این شماره قبلاً حساب ساخته شده. با رمز وارد بشید یا با ما تماس بگیرید." } });

  await createCustomerSession(customer.id);
  redirect(safeNext(formData.get("next")));
}

/* -------------------------------------------------------------------------- */
/*  خروج                                                                       */
/* -------------------------------------------------------------------------- */

export async function logout(): Promise<void> {
  await destroyCustomerSession();
  redirect("/");
}

export async function logoutOtherDevices(): Promise<void> {
  const customer = await requireCustomer();
  await destroyOtherCustomerSessions(customer.id);
  revalidatePath("/account/profile");
}

/* -------------------------------------------------------------------------- */
/*  پروفایل و رمز                                                              */
/* -------------------------------------------------------------------------- */

export type FormState = {
  status: "idle" | "success" | "error";
  message?: string;
  errors?: FieldErrors;
};

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => v || null);

const profileSchema = z.object({
  fullName: z.string().trim().min(2, "اسمتون رو بنویسید.").max(160),
  email: z
    .string()
    .trim()
    .max(190)
    .optional()
    .transform((v) => v?.toLowerCase() || null)
    .refine((v) => !v || z.email().safeParse(v).success, "ایمیل درست نیست."),
  companyName: optionalText(190),
  city: optionalText(80),
});

export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const customer = await requireCustomer();
  const parsed = profileSchema.safeParse({
    fullName: formData.get("fullName") ?? "",
    email: formData.get("email") ?? "",
    companyName: formData.get("companyName") ?? "",
    city: formData.get("city") ?? "",
  });
  if (!parsed.success) return { status: "error", errors: toFieldErrors(parsed.error) };

  await db
    .update(customers)
    .set({
      ...parsed.data,
      type: parsed.data.companyName ? "COMPANY" : "INDIVIDUAL",
      updatedAt: new Date(),
    })
    .where(eq(customers.id, customer.id));

  revalidatePath("/account", "layout");
  const next = formData.get("next");
  if (typeof next === "string" && next) redirect(safeNext(next));
  return { status: "success", message: "ذخیره شد." };
}

export async function setPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const customer = await requireCustomer();
  const password = String(formData.get("password") ?? "");
  const repeat = String(formData.get("repeat") ?? "");

  if (password.length < 8) {
    return { status: "error", errors: { password: "رمز حداقل ۸ حرف باشه." } };
  }
  if (password !== repeat) {
    return { status: "error", errors: { repeat: "دو رمز با هم یکی نیستن." } };
  }

  await db
    .update(customers)
    .set({ passwordHash: await hashPassword(password), failedLoginCount: 0, lockedUntil: null })
    .where(eq(customers.id, customer.id));
  // رمز عوض شد: هر دستگاه دیگری که با رمز قبلی وارد شده بیرون می‌رود
  await destroyOtherCustomerSessions(customer.id);
  revalidatePath("/account/profile");
  return { status: "success", message: "رمز ذخیره شد. از این به بعد با شماره و همین رمز هم می‌تونید وارد بشید." };
}

export async function unlinkGoogle(): Promise<void> {
  const customer = await requireCustomer();
  await db
    .update(customers)
    .set({ googleSub: null, googleEmail: null, updatedAt: new Date() })
    .where(eq(customers.id, customer.id));
  revalidatePath("/account/profile");
}

/* -------------------------------------------------------------------------- */
/*  آدرس‌ها                                                                    */
/* -------------------------------------------------------------------------- */

const MAX_ADDRESSES = 10;

const addressSchema = z.object({
  label: z.string().trim().min(1, "یه اسم کوتاه بذارید، مثلاً «مغازه».").max(60),
  recipientName: z.string().trim().min(2, "اسم تحویل‌گیرنده رو بنویسید.").max(160),
  recipientPhone: z
    .string()
    .trim()
    .transform(normalizePhone)
    .refine((v) => /^0\d{10}$/.test(v), "شماره تماس درست نیست."),
  province: z.string().trim().min(2, "استان رو بنویسید.").max(80),
  city: z.string().trim().min(2, "شهر رو بنویسید.").max(80),
  address: z.string().trim().min(8, "آدرس رو کامل‌تر بنویسید.").max(500),
  postalCode: z
    .string()
    .trim()
    .transform((v) => toEnDigits(v).replace(/\D/g, ""))
    .refine((v) => v === "" || v.length === 10, "کد پستی ۱۰ رقمه.")
    .transform((v) => v || null),
  isDefault: z.boolean(),
});

export async function saveAddress(_prev: FormState, formData: FormData): Promise<FormState> {
  const customer = await requireCustomer();
  const id = String(formData.get("id") ?? "");
  const parsed = addressSchema.safeParse({
    label: formData.get("label") ?? "",
    recipientName: formData.get("recipientName") ?? "",
    recipientPhone: formData.get("recipientPhone") ?? "",
    province: formData.get("province") ?? "",
    city: formData.get("city") ?? "",
    address: formData.get("address") ?? "",
    postalCode: formData.get("postalCode") ?? "",
    isDefault: formData.get("isDefault") === "on",
  });
  if (!parsed.success) return { status: "error", errors: toFieldErrors(parsed.error) };

  const existing = await db
    .select({ id: customerAddresses.id })
    .from(customerAddresses)
    .where(eq(customerAddresses.customerId, customer.id));

  const isDefault = parsed.data.isDefault || existing.length === 0;

  await db.transaction(async (tx) => {
    if (isDefault) {
      await tx
        .update(customerAddresses)
        .set({ isDefault: false })
        .where(eq(customerAddresses.customerId, customer.id));
    }
    if (id) {
      await tx
        .update(customerAddresses)
        .set({ ...parsed.data, isDefault, updatedAt: new Date() })
        .where(and(eq(customerAddresses.id, id), eq(customerAddresses.customerId, customer.id)));
    } else {
      if (existing.length >= MAX_ADDRESSES) return;
      await tx.insert(customerAddresses).values({ ...parsed.data, isDefault, customerId: customer.id });
    }
  });

  if (!id && existing.length >= MAX_ADDRESSES) {
    return { status: "error", message: `بیشتر از ${toFaDigits(MAX_ADDRESSES)} آدرس نمی‌شه نگه داشت.` };
  }
  revalidatePath("/account/addresses");
  return { status: "success", message: "آدرس ذخیره شد." };
}

export async function deleteAddress(formData: FormData): Promise<void> {
  const customer = await requireCustomer();
  const id = String(formData.get("id") ?? "");
  await db
    .delete(customerAddresses)
    .where(and(eq(customerAddresses.id, id), eq(customerAddresses.customerId, customer.id)));
  revalidatePath("/account/addresses");
}

export async function makeDefaultAddress(formData: FormData): Promise<void> {
  const customer = await requireCustomer();
  const id = String(formData.get("id") ?? "");
  await db.transaction(async (tx) => {
    await tx
      .update(customerAddresses)
      .set({ isDefault: false })
      .where(eq(customerAddresses.customerId, customer.id));
    await tx
      .update(customerAddresses)
      .set({ isDefault: true })
      .where(and(eq(customerAddresses.id, id), eq(customerAddresses.customerId, customer.id)));
  });
  revalidatePath("/account/addresses");
}
