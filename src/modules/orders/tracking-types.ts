/**
 * انواع و کمک‌تابع‌های مشترک «پیگیری سفارش» — هم سرور، هم کلاینت.
 */
import type { ToneKey } from "@/lib/constants";
import { toEnDigits } from "@/lib/utils";

export type TrackStageState = "done" | "current" | "upcoming";

export type TrackStage = {
  key: string;
  label: string;
  description: string;
  state: TrackStageState;
  /** ISO — زمان ورود به این مرحله، اگر معلوم باشد */
  at: string | null;
};

export type TrackedItem = {
  name: string;
  sku: string | null;
  slug: string | null;
  imageUrl: string | null;
  quantity: number;
  unit: string;
  unitPrice: number | null;
  lineTotal: number | null;
};

export type TrackedOrder = {
  number: string;
  typeLabel: string;
  statusLabel: string;
  statusDescription: string;
  statusTone: ToneKey;
  /** لغو یا رد شده */
  closed: boolean;
  createdAt: string;
  quoteValidUntil: string | null;
  quoteExpired: boolean;
  items: TrackedItem[];
  totals: { subtotal: number; discount: number; tax: number; shipping: number; total: number } | null;
  paymentLabel: string;
  paymentTone: ToneKey;
  paid: boolean;
  canPay: boolean;
  stages: TrackStage[];
};

/**
 * شمارهٔ پرونده را به شکل استاندارد درمی‌آورد: «arq ۱۴۰۴ ۴۲» → «ARQ-1404-0042».
 * ورودیِ بی‌شکل همان‌طور (بزرگ‌شده) برمی‌گردد تا جست‌وجو صرفاً چیزی پیدا نکند.
 */
export function normalizeOrderNumber(input: string): string {
  const compact = toEnDigits(input).toUpperCase().replace(/[^A-Z0-9]/g, "");
  const match = /^(AR[QO])(\d{4})(\d{1,8})$/.exec(compact);
  if (!match) return compact;
  const [, prefix, year, seq] = match;
  return `${prefix}-${year}-${seq!.padStart(4, "0")}`;
}
