/**
 * وضعیت پرونده به زبان مشتری.
 *
 * برچسب‌های constants.ts برای کارشناس نوشته شده‌اند («رد شده: نامعتبر یا
 * اسپم») و جلوی مشتری نباید بیایند.
 */
import type { OrderStatus } from "@/db/schema";
import type { ToneKey } from "@/lib/constants";

export const CUSTOMER_STATUS: Record<OrderStatus, { label: string; tone: ToneKey; hint: string }> = {
  NEW: { label: "ثبت شد", tone: "info", hint: "سفارشتون رسید. به‌زودی یه کارشناس بررسیش می‌کنه و قیمت رو می‌گه." },
  REVIEWING: { label: "در حال بررسی", tone: "warn", hint: "داریم موجودی و قیمت رو درمیاریم." },
  QUOTED: { label: "قیمت اعلام شد", tone: "brand", hint: "قیمت پایین همین صفحه‌ست. برای نهایی کردن بهمون زنگ بزنید." },
  AWAITING_CUSTOMER: { label: "منتظر جواب شما", tone: "warn", hint: "یه سؤال یا تأیید از طرف شما مونده. لطفاً تماس بگیرید." },
  CONFIRMED: { label: "تأیید شد", tone: "ok", hint: "سفارش نهایی شد و داره آماده می‌شه." },
  IN_PROGRESS: { label: "در حال آماده‌سازی", tone: "brand", hint: "قطعه‌ها دارن جمع و بسته‌بندی می‌شن." },
  SHIPPED: { label: "ارسال شد", tone: "brand", hint: "بسته تو راهه." },
  COMPLETED: { label: "تحویل شد", tone: "ok", hint: "این سفارش تموم شد. ممنون که از ما خرید کردید." },
  CANCELLED: { label: "لغو شد", tone: "neutral", hint: "این سفارش لغو شده." },
  REJECTED: { label: "بسته شد", tone: "neutral", hint: "این سفارش بسته شده. اگه سؤالی دارید تماس بگیرید." },
};

/** مراحل نوار پیشرفت؛ ایده از 21st.dev «Delivery progress» (ibrandify) */
export const PROGRESS_STEPS = ["ثبت", "بررسی", "اعلام قیمت", "تأیید", "آماده‌سازی", "ارسال", "تحویل"] as const;

const STEP_OF: Partial<Record<OrderStatus, number>> = {
  NEW: 0,
  REVIEWING: 1,
  QUOTED: 2,
  AWAITING_CUSTOMER: 2,
  CONFIRMED: 3,
  IN_PROGRESS: 4,
  SHIPPED: 5,
  COMPLETED: 6,
};

/** null یعنی پرونده از مسیر خارج شده (لغو یا بسته) */
export function progressStep(status: OrderStatus): number | null {
  return STEP_OF[status] ?? null;
}
