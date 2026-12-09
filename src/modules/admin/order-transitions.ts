/**
 * قواعد گذار وضعیت سفارش.
 *
 * در نوار گردش‌کار پنل یک کلیک وضعیت را عوض می‌کند و برای «قیمت اعلام شد»،
 * «تأیید شد»، «ارسال شد» و «لغو شد» به خود مشتری پیامک می‌رود. پس یک کلیک
 * اشتباه — مثلاً «ارسال شده» روی استعلامی که هنوز قیمت نگرفته — به مشتری خبر
 * نادرست می‌دهد. این قواعد فقط جلوی پرش‌های بی‌معنی را می‌گیرند و هر مسیر
 * کاری واقعی (حتی سفارش تلفنی: جدید → تأیید شده → ارسال) باز می‌ماند.
 *
 * هم اکشن سرور و هم دکمه‌های پنل از همین تابع می‌خوانند تا دکمهٔ غیرمجاز از
 * پیش غیرفعال باشد و دلیلش را بگوید.
 */
import type { OrderStatus } from "@/db/schema";

/** پروندهٔ لغو یا ردشده فقط به «در حال بررسی» بازگشایی می‌شود */
const DROPPED: readonly OrderStatus[] = ["CANCELLED", "REJECTED"];

/** وضعیت‌هایی که یعنی مشتری خرید را نهایی کرده */
const AFTER_CONFIRM: readonly OrderStatus[] = ["CONFIRMED", "IN_PROGRESS", "SHIPPED", "COMPLETED"];

/** آماده‌سازی، ارسال و تکمیل فقط بعد از تأیید خرید معنا دارد */
const NEEDS_CONFIRMATION: readonly OrderStatus[] = ["IN_PROGRESS", "SHIPPED", "COMPLETED"];

export type OrderTransitionContext = {
  /** جمع پیش‌فاکتور به تومان؛ صفر یعنی هنوز قیمتی ثبت نشده */
  total: number;
};

/**
 * دلیل ممنوع بودن گذار، یا null اگر مجاز است. ماندن در همان وضعیت همیشه مجاز
 * است (کاری نمی‌کند).
 */
export function orderTransitionError(
  from: OrderStatus,
  to: OrderStatus,
  { total }: OrderTransitionContext,
): string | null {
  if (from === to) return null;

  if (DROPPED.includes(from) && to !== "REVIEWING") {
    return "این پرونده لغو یا رد شده است؛ برای ادامهٔ کار اول آن را به «در حال بررسی» برگردانید.";
  }

  // تکمیل‌شده فقط به مرحله‌های بعد از تأیید برمی‌گردد (اصلاح کلیک زودهنگام)، یا لغو
  if (from === "COMPLETED" && !AFTER_CONFIRM.includes(to) && to !== "CANCELLED") {
    return "این پرونده تکمیل شده است؛ فقط به مرحله‌های بعد از تأیید برمی‌گردد یا لغو می‌شود.";
  }

  if (to === "QUOTED" && total <= 0) {
    return "پیش‌فاکتور هنوز قیمتی ندارد؛ اول قیمت اقلام را در پیش‌فاکتور ثبت کنید تا پیامک «قیمت اعلام شد» بی‌قیمت به مشتری نرود.";
  }

  if (NEEDS_CONFIRMATION.includes(to) && !AFTER_CONFIRM.includes(from)) {
    return "این مرحله بعد از تأیید خرید مشتری است؛ اول وضعیت را «تأیید شده» کنید.";
  }

  return null;
}
