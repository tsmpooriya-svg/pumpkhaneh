/**
 * برچسب‌های تیکت، یک بار برای مشتری و یک بار برای کارشناس.
 * این فایل server-only نیست چون فرم‌های کلاینت هم دسته‌ها را لازم دارند.
 */
import type { TicketCategory, TicketStatus } from "@/db/schema";
import type { ToneKey } from "@/lib/constants";

export const TICKET_CATEGORIES: Record<TicketCategory, string> = {
  ORDER: "سفارش و قیمت",
  TECHNICAL: "سؤال فنی",
  SHIPPING: "ارسال و تحویل",
  OTHER: "موضوع دیگه",
};

export const TICKET_CATEGORY_KEYS = Object.keys(TICKET_CATEGORIES) as TicketCategory[];

/** وضعیت به زبان مشتری */
export const CUSTOMER_TICKET_STATUS: Record<TicketStatus, { label: string; tone: ToneKey }> = {
  OPEN: { label: "منتظر جواب پشتیبانی", tone: "warn" },
  ANSWERED: { label: "جواب داده شد", tone: "ok" },
  CLOSED: { label: "بسته شد", tone: "neutral" },
};

/** وضعیت برای کارشناس */
export const STAFF_TICKET_STATUS: Record<TicketStatus, { label: string; tone: ToneKey }> = {
  OPEN: { label: "منتظر جواب ما", tone: "warn" },
  ANSWERED: { label: "جواب داده شد", tone: "ok" },
  CLOSED: { label: "بسته", tone: "neutral" },
};

export const TICKET_BODY_MAX = 2000;
export const TICKET_SUBJECT_MAX = 120;
