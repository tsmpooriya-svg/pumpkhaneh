"use server";

import { and, count, eq, gt, sql } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { db } from "@/db";
import { activityLogs, users } from "@/db/schema";
import { logActivity } from "@/lib/activity";
import {
  createSession,
  destroySession,
  getCurrentUser,
  getClientIp,
  verifyPassword,
} from "@/lib/auth";
import { RATE_LIMITS, rateLimit, refundRateLimit } from "@/lib/rate-limit";
import { LOGIN_ANIM_COOKIE } from "@/modules/auth/constants";
import { loginSchema, toFieldErrors, type FieldErrors } from "@/lib/validation";

/**
 * قفل در سطح حساب.
 *
 * ده شکست پشت‌سرهم در یک ربع ساعت، حساب را یک ربع می‌بندد.
 *
 * هر قفلی در سطح حساب این را هم می‌دهد که کسی می‌تواند عمداً حساب دیگری را
 * ببندد — ده حدس غلط کافی است. مبادله‌اش آگاهانه است: پانزده دقیقه دردسر است،
 * نه از کار افتادن، در برابر حمله‌ای که سقف IP اصلاً نمی‌بیندش. به همین دلیل
 * هم آستانه سخاوتمند است و هم مدت کوتاه.
 *
 * سقف IP پایین‌تر از این آستانه است، پس از یک آی‌پی هرگز به قفل نمی‌رسیم —
 * و لازم هم نیست: آنجا خودِ سقف IP جلو را گرفته. این شمارنده برای وقتی است
 * که تلاش‌ها از ده آی‌پی مختلف بیایند و هیچ‌کدام به سقف خودشان نرسند.
 */
const MAX_FAILURES = 10;
const LOCK_MINUTES = 15;
/** شکستی قدیمی‌تر از این، دیگر به شمارش امروز ربطی ندارد */
const WINDOW_MINUTES = 15;

/**
 * سقف شکست هر IP، شمرده‌شده در پایگاه داده.
 *
 * سقف `rateLimit` در حافظهٔ همان پروسه است. روی Netlify هر درخواست ممکن است
 * به نمونهٔ تازه‌ای از تابع برسد، پس آن شمارنده بین نمونه‌ها مشترک نیست و سقف
 * واقعی در شمار نمونه‌ها ضرب می‌شود. هر شکست ورود همین حالا با IP در
 * activity_logs ثبت می‌شود؛ شمردن همان ردیف‌ها سقفی می‌دهد که همهٔ نمونه‌ها
 * می‌بینند، بی‌جدول تازه. کمی بالاتر از سقف حافظه‌ای است تا روی یک سرور تنها
 * رفتار همان بماند.
 */
const MAX_IP_FAILURES = 10;

async function recentFailuresFromIp(ip: string): Promise<number> {
  const since = new Date(Date.now() - WINDOW_MINUTES * 60_000);
  const [row] = await db
    .select({ n: count() })
    .from(activityLogs)
    .where(
      and(
        eq(activityLogs.action, "login_failed"),
        eq(activityLogs.ip, ip),
        gt(activityLogs.createdAt, since),
      ),
    );
  return row?.n ?? 0;
}


export type LoginState = {
  status: "idle" | "error" | "success";
  message?: string;
  errors?: FieldErrors;
  /** نام کاربر برای پیام خوش‌آمد در انیمیشن ورود */
  name?: string;
};

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const headerList = await headers();
  const ip = getClientIp(headerList) ?? "unknown";

  const limit = rateLimit(`login:${ip}`, RATE_LIMITS.login);
  if (!limit.success) {
    return {
      status: "error",
      message: `تلاش‌های ناموفق زیاد بوده است. ${Math.ceil(limit.retryAfterSeconds / 60)} دقیقه دیگر تلاش کنید.`,
    };
  }

  if (ip !== "unknown" && (await recentFailuresFromIp(ip)) >= MAX_IP_FAILURES) {
    return {
      status: "error",
      message: `تلاش‌های ناموفق زیاد بوده است. ${WINDOW_MINUTES} دقیقه دیگر تلاش کنید.`,
    };
  }

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { status: "error", errors: toFieldErrors(parsed.error) };
  }

  const email = parsed.data.email.toLowerCase();
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);

  // پیام خطا عمداً یکسان است تا مهاجم نفهمد کدام ایمیل در سیستم وجود دارد
  const invalid: LoginState = { status: "error", message: "ایمیل یا رمز عبور نادرست است." };

  if (!user) {
    // برای یکسان‌سازی زمان پاسخ، یک مقایسه ساختگی انجام می‌شود
    await verifyPassword(parsed.data.password, "$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinva");
    await logActivity({ action: "login_failed", entity: "user", summary: `تلاش ناموفق ورود با ایمیل ${email}` });
    return invalid;
  }

  /*
    ترتیب اینجا امنیتی است: رمز عبور همیشه پیش از هر پیام اختصاصی بررسی می‌شود.
    اگر «حساب غیرفعال است» پیش از بررسی رمز برگردد، هر کسی با فرستادن یک رمز
    دلخواه می‌فهمد که آن ایمیل در سیستم وجود دارد — همان چیزی که پیام یکسانِ
    بالا برای پنهان کردنش هست.
  */
  const valid = await verifyPassword(parsed.data.password, user.passwordHash);
  if (!valid) {
    /*
      شمارنده پیش از ثبت، بر اساس پنجره بازنشانی می‌شود: ده شکستِ پراکنده در
      چند ماه نباید همان وزن ده شکست در یک دقیقه را داشته باشد.
    */
    /*
      افزایش در خود SQL و اتمی انجام می‌شود: خواندن-افزودن-نوشتن در جاوااسکریپت، با
      درخواست‌های هم‌زمان همه «۰» می‌خواندند و همه «۱» می‌نوشتند و شمارنده هرگز به
      سقف نمی‌رسید.
    */
    const windowStart = new Date(Date.now() - WINDOW_MINUTES * 60_000);
    const [updated] = await db
      .update(users)
      .set({
        failedLoginCount: sql`case when ${users.failedLoginAt} is not null and ${users.failedLoginAt} > ${windowStart} then ${users.failedLoginCount} + 1 else 1 end`,
        failedLoginAt: new Date(),
      })
      .where(eq(users.id, user.id))
      .returning({ count: users.failedLoginCount });

    const locked = (updated?.count ?? 0) >= MAX_FAILURES;
    if (locked) {
      await db
        .update(users)
        .set({ failedLoginCount: 0, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000) })
        .where(eq(users.id, user.id));
    }

    await logActivity({
      userId: user.id,
      action: "login_failed",
      entity: "user",
      entityId: user.id,
      summary: locked
        ? `حساب ${user.email} پس از ${MAX_FAILURES} تلاش ناموفق قفل شد`
        : `رمز عبور نادرست برای ${user.email}`,
    });
    return invalid;
  }

  /*
    از اینجا به بعد، رمز درست بوده.

    پیام‌های اختصاصی عمداً همین‌جا می‌آیند و نه زودتر: کسی که رمز را می‌داند
    صاحب حساب است، پس گفتن «قفل است» یا «غیرفعال است» به او چیزی لو نمی‌دهد.
    اگر همین بررسی‌ها پیش از تأیید رمز بودند، هر کسی با یک رمز دلخواه می‌فهمید
    که آن ایمیل در سیستم وجود دارد — همان چیزی که پیام یکسانِ بالا برای پنهان
    کردنش هست.

    قفل، ورودِ با رمزِ درست را هم می‌بندد. اگر نمی‌بست، حمله‌ای که سرانجام رمز
    را پیدا می‌کرد از قفل رد می‌شد و قفل بی‌معنا بود.
  */
  if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
    const minutes = Math.max(1, Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000));
    return {
      status: "error",
      message: `حساب شما به‌دلیل تلاش‌های ناموفق موقتاً قفل است. ${minutes} دقیقه دیگر تلاش کنید.`,
    };
  }

  if (!user.isActive) {
    await logActivity({
      userId: user.id,
      action: "login_failed",
      entity: "user",
      entityId: user.id,
      summary: `ورود حساب غیرفعال ${user.email}`,
    });
    return { status: "error", message: "حساب کاربری شما غیرفعال شده است. با مدیر سیستم تماس بگیرید." };
  }

  await createSession(user.id);
  // سقف حافظه‌ای IP فقط برای شکست‌هاست؛ این تلاش موفق بود
  refundRateLimit(`login:${ip}`);
  // ورود موفق، صفحه را پاک می‌کند: شمارنده و قفل هر دو می‌روند
  await db
    .update(users)
    .set({ lastLoginAt: new Date(), failedLoginCount: 0, failedLoginAt: null, lockedUntil: null })
    .where(eq(users.id, user.id));
  await logActivity({
    userId: user.id,
    action: "login",
    entity: "user",
    entityId: user.id,
    summary: `${user.name} وارد پنل شد.`,
  });

  /*
   * به‌جای redirect مستقیم، موفقیت برمی‌گردد تا فرم انیمیشن ورود را نشان دهد و
   * خودش به /admin برود. بدون جاوااسکریپت هم کار می‌کند: صفحهٔ ورود دوباره
   * رندر می‌شود، نشست را می‌بیند و خودش به /admin هدایت می‌کند.
   */
  // تنظیم کوکی نشست، صفحهٔ ورود را دوباره رندر می‌کند و آن صفحه کاربرِ واردشده
  // را فوراً به /admin می‌برد؛ این نشانهٔ چندثانیه‌ای می‌گوید «اول انیمیشن».
  (await cookies()).set(LOGIN_ANIM_COOKIE, "1", {
    maxAge: 6,
    httpOnly: true,
    sameSite: "lax",
    path: "/admin/login",
  });

  return { status: "success", name: user.name };
}

export async function logout() {
  const user = await getCurrentUser();
  if (user) {
    await logActivity({
      userId: user.id,
      action: "logout",
      entity: "user",
      entityId: user.id,
      summary: `${user.name} از پنل خارج شد.`,
    });
  }
  await destroySession();
  redirect("/admin/login");
}
