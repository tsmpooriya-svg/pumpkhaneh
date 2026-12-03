/**
 * =============================================================================
 *  فهرست کلیدهای تنظیمات که پنل مدیریت باید نشان دهد
 * =============================================================================
 *  فرم تنظیمات روی ردیف‌های جدول `settings` حلقه می‌زند. یعنی کلیدی که هیچ‌وقت
 *  ردیفی برایش ساخته نشده، در پنل دیده نمی‌شود و مدیر راهی برای پر کردنش ندارد —
 *  مگر با seed، که روی production اجرا نمی‌شود.
 *
 *  این فهرست همان کمبود را پر می‌کند: پنل ردیف‌های موجود را با این تعریف‌ها
 *  ادغام می‌کند و هر کلیدِ نبوده با مقدار پیش‌فرضش نمایش داده می‌شود. با اولین
 *  ذخیره، ردیفش در پایگاه داده ساخته می‌شود. هیچ مایگریشنی لازم نیست.
 *
 *  مقدار پیش‌فرض اینجا فقط برای نمایش در فرم است؛ رفتار سایت عمومی از
 *  `resolveSiteSettings` می‌آید.
 * =============================================================================
 */

export type SettingDefinition = {
  key: string;
  group: string;
  label: string;
  value: string | boolean;
};

export const SETTING_DEFINITIONS: readonly SettingDefinition[] = [
  /* ------------------------------ شبکه‌های اجتماعی ------------------------------ */
  { key: "contact.whatsapp", group: "social", label: "شماره واتس‌اپ (مثلاً ۰۹۱۲۱۲۳۴۵۶۷)", value: "" },
  { key: "social.instagram", group: "social", label: "نشانی صفحه اینستاگرام", value: "" },
  { key: "social.telegram", group: "social", label: "نشانی کانال یا آیدی تلگرام", value: "" },
  { key: "social.linkedin", group: "social", label: "نشانی صفحه لینکدین", value: "" },

  /* ---------------------------------- نمادها ---------------------------------- */
  { key: "trust.enamadId", group: "trust", label: "شناسه اینماد (id)", value: "" },
  { key: "trust.enamadCode", group: "trust", label: "کد اینماد (Code)", value: "" },
  { key: "trust.samandehiUrl", group: "trust", label: "لینک تأیید ساماندهی", value: "" },
  { key: "trust.samandehiImage", group: "trust", label: "نشانی تصویر نشان ساماندهی", value: "" },

  /* -------------------------------- اطلاعات حقوقی -------------------------------- */
  { key: "legal.companyName", group: "legal", label: "نام ثبتی شرکت/فروشگاه", value: "" },
  { key: "legal.registrationNo", group: "legal", label: "شماره ثبت", value: "" },
  { key: "legal.nationalId", group: "legal", label: "شناسه ملی", value: "" },
  { key: "legal.returnDays", group: "legal", label: "مهلت انصراف از خرید (روز)", value: "" },
  { key: "legal.reviewed", group: "legal", label: "متن شرایط و قوانین بازبینی حقوقی شده است", value: false },

  /* ---------------------------------- قابلیت‌ها ---------------------------------- */
  { key: "features.onlinePayment", group: "features", label: "پرداخت آنلاین پیش‌فاکتور (زرین‌پال)", value: false },
  { key: "features.quickContact", group: "features", label: "دکمه شناور تماس سریع روی موبایل", value: true },
];

/** ردیف‌های پایگاه داده را با تعریف‌ها ادغام می‌کند؛ ردیف موجود همیشه برنده است */
export function withDefinedSettings<T extends { key: string }>(
  rows: T[],
  toRow: (definition: SettingDefinition) => T,
): T[] {
  const existing = new Set(rows.map((r) => r.key));
  const missing = SETTING_DEFINITIONS.filter((d) => !existing.has(d.key)).map(toRow);
  return [...rows, ...missing];
}
