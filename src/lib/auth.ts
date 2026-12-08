/**
 * =============================================================================
 *  احراز هویت پنل مدیریت
 * =============================================================================
 *  الگو: توکن مبهم (opaque) + هش SHA-256 در پایگاه داده.
 *
 *  چرا JWT نه؟ توکن مبهم امکان «ابطال فوری نشست» را می‌دهد (خروج از همه
 *  دستگاه‌ها، غیرفعال کردن کاربر)، که برای پنل مدیریت یک الزام امنیتی است.
 *  کوکی httpOnly + sameSite=lax + secure در production تنظیم می‌شود.
 * =============================================================================
 */
import "server-only";

import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cache } from "react";

import bcrypt from "bcryptjs";
import { and, eq, gt, lt } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { db } from "@/db";
import { sessions, users, type UserRole } from "@/db/schema";
import { can, canWrite, type PermissionKey } from "@/lib/constants";

export const SESSION_COOKIE = "aria_session";
const SESSION_TTL_DAYS = 7;
const BCRYPT_ROUNDS = 12;

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl: string | null;
  /** رمزش هنوز همان رمز عمومیِ دادهٔ نمونه است؛ تا عوض نشود، پنل فقط فرم تغییر رمز را نشان می‌دهد */
  mustChangePassword: boolean;
};

/* ------------------------------ رمز عبور --------------------------------- */

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

export function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

/**
 * هش رمزهایی که همه می‌دانند.
 *
 * netlify-db/0002_catalog_data.sql سه حساب نمونه (admin@ / sales@ / editor@
 * example.com) را با همین هش می‌سازد، و رمزش (Admin@12345) در README و
 * src/db/seed.ts آمده. روی سایت واقعی، هر کس این را بخواند می‌تواند با نقش
 * OWNER وارد پنل شود. حساب غیرفعال نمی‌شود — شاید صاحب سایت با همین حساب کار
 * می‌کند و قفل شدنش راه برگشت ندارد — ولی تا رمز عوض نشود، پنل در production
 * جز فرم تغییر رمز چیزی نشان نمی‌دهد و هیچ اکشنی با مجوز اجرا نمی‌شود.
 *
 * مقایسهٔ رشتهٔ هش کافی است: این هش‌ها از فایل SQL ثابت آمده‌اند. در توسعه
 * (next dev) اعمال نمی‌شود تا پنل محلی و آزمون‌های دود با دادهٔ نمونه کار کنند.
 */
const PUBLIC_SEED_PASSWORD_HASHES: ReadonlySet<string> = new Set([
  "$2b$12$uRFDuxZnMr3r6WG7R/fxNe.e6Qc7skvNwFguzUqCCJwRg/DPIRfXW",
]);

export function hasPublicSeedPassword(passwordHash: string): boolean {
  return process.env.NODE_ENV === "production" && PUBLIC_SEED_PASSWORD_HASHES.has(passwordHash);
}

/* ------------------------------- توکن‌ها ---------------------------------- */

function generateToken(): string {
  return randomBytes(32).toString("hex");
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** مقایسه ثابت‌زمان برای جلوگیری از timing attack */
export function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/* ------------------------------- نشست‌ها ---------------------------------- */

export async function createSession(userId: string): Promise<void> {
  const token = generateToken();
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);

  const headerList = await headers();

  await db.insert(sessions).values({
    userId,
    tokenHash,
    expiresAt,
    userAgent: headerList.get("user-agent")?.slice(0, 400) ?? null,
    ip: getClientIp(headerList),
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });

  // پاکسازی تنبل نشست‌های منقضی
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
  }
  cookieStore.delete(SESSION_COOKIE);
}

/**
 * شناسهٔ نشست جاری.
 *
 * صفحهٔ پروفایل باید بتواند «همین دستگاه» را در فهرست نشست‌ها علامت بزند و
 * جلوی ابطال ناخواستهٔ خودش را بگیرد. توکن هرگز بیرون نمی‌رود؛ فقط شناسهٔ
 * ردیف برمی‌گردد.
 */
export async function getCurrentSessionId(): Promise<string | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const [row] = await db
    .select({ id: sessions.id })
    .from(sessions)
    .where(eq(sessions.tokenHash, hashToken(token)))
    .limit(1);
  return row?.id ?? null;
}

/** ابطال تمام نشست‌های یک کاربر — مثلاً هنگام غیرفعال‌سازی حساب */
export async function destroyAllSessions(userId: string): Promise<void> {
  await db.delete(sessions).where(eq(sessions.userId, userId));
}

/**
 * کاربر جاری. با cache() در طول یک request فقط یک بار به دیتابیس می‌رود،
 * حتی اگر ده‌ها کامپوننت آن را صدا بزنند.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      avatarUrl: users.avatarUrl,
      isActive: users.isActive,
      passwordHash: users.passwordHash,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.tokenHash, hashToken(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);

  const user = rows[0];
  if (!user || !user.isActive) return null;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatarUrl: user.avatarUrl,
    mustChangePassword: hasPublicSeedPassword(user.passwordHash),
  };
});

/** در Server Action ها استفاده می‌شود؛ در صورت نبود نشست خطا پرتاب می‌کند */
export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new AuthError("برای انجام این عملیات باید وارد شوید.");
  return user;
}

const MUST_CHANGE_PASSWORD_MESSAGE =
  "رمز این حساب هنوز رمز پیش‌فرض عمومی است. اول از «حساب من» رمز را عوض کنید.";

export async function requirePermission(key: PermissionKey): Promise<SessionUser> {
  const user = await requireUser();
  if (user.mustChangePassword) throw new AuthError(MUST_CHANGE_PASSWORD_MESSAGE);
  if (!can(user.role, key)) {
    throw new AuthError("شما به این بخش دسترسی ندارید.");
  }
  return user;
}

export async function requireWritePermission(key: PermissionKey): Promise<SessionUser> {
  const user = await requireUser();
  if (user.mustChangePassword) throw new AuthError(MUST_CHANGE_PASSWORD_MESSAGE);
  if (!canWrite(user.role, key)) {
    throw new AuthError("حساب شما فقط اجازه مشاهده دارد و نمی‌تواند این تغییر را انجام دهد.");
  }
  return user;
}

export async function requirePageAccess(key: PermissionKey): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (user.mustChangePassword) redirect("/admin/profile");
  if (!can(user.role, key)) redirect("/admin");
  return user;
}

export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthError";
  }
}

/* --------------------------------- کمکی ---------------------------------- */

/**
 * نشانی واقعی کلاینت، برای کلید محدودسازی نرخ.
 *
 * استقرار پشت یک reverse proxy مورد اعتماد است و همان proxy باید هر دو هدر
 * زیر را بازنویسی کند (نه صرفاً عبور دهد) — به README بخش «استقرار» ببینید.
 *
 * X-Real-IP تک‌مقداری است و proxy آن را جایگزین می‌کند، پس اولویت با آن است.
 * در X-Forwarded-For آخرین مقدار خوانده می‌شود نه اولی: هر مقداری که کلاینت
 * خودش بفرستد در ابتدای فهرست می‌نشیند، بنابراین خواندن مقدار اول یعنی مهاجم
 * می‌تواند با یک هدر ساختگی سطل محدودسازی تازه بگیرد.
 */
export function getClientIp(headerList: Headers): string | null {
  /*
    روی Netlify جلوی برنامه nginx نیست که X-Real-IP را بازنویسی کند؛ هر مقداری
    که کلاینت بفرستد ممکن است دست‌نخورده برسد. Netlify فقط برای
    x-nf-client-connection-ip تضمین می‌دهد و سرآیندهای x-nf-* را خودش
    می‌گذارد. پس آنجا فقط همان خوانده می‌شود. بیرون از Netlify این سرآیند
    هیچ اعتباری ندارد (هر کسی می‌تواند بفرستدش)، پس خوانده نمی‌شود.
  */
  if (isNetlifyRuntime()) {
    const netlifyIp = headerList.get("x-nf-client-connection-ip")?.trim();
    if (netlifyIp) return netlifyIp.slice(0, 60);
  }

  const realIp = headerList.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 60);

  const forwarded = headerList.get("x-forwarded-for");
  if (forwarded) {
    const hops = forwarded
      .split(",")
      .map((hop) => hop.trim())
      .filter(Boolean);
    const nearest = hops[hops.length - 1];
    if (nearest) return nearest.slice(0, 60);
  }

  return null;
}

/**
 * آیا کد داخل توابع Netlify اجرا می‌شود؟
 *
 * متغیر محیطی NETLIFY فقط هنگام build هست، نه در runtime توابع. ولی runtime
 * توابع Netlify (که سرور Next روی آن اجرا می‌شود) شیء سراسری `Netlify` را
 * تعریف می‌کند. برای آزمون یا محیط‌های دیگر، CLIENT_IP_SOURCE=netlify هم همین
 * را روشن می‌کند.
 */
function isNetlifyRuntime(): boolean {
  if (process.env.CLIENT_IP_SOURCE === "netlify") return true;
  return "Netlify" in globalThis;
}
