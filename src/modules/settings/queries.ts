/**
 * =============================================================================
 *  تنظیمات سایت — لایه خواندن
 * =============================================================================
 *  تا پیش از این، جدول `settings` فقط نوشته می‌شد: پنل مدیریت مقدارها را
 *  ذخیره می‌کرد اما هیچ‌جای سایت عمومی آن‌ها را نمی‌خواند. یعنی مدیر نام
 *  شرکت یا شماره تماس را عوض می‌کرد و هیچ اتفاقی نمی‌افتاد.
 *
 *  الگوی این ماژول:
 *
 *      پایگاه داده  →  منبع حقیقت
 *      config/site  →  مقدار پیش‌فرض (fallback)
 *
 *  نتیجه: روی نصب تازه و بدون هیچ ردیفی در جدول، سایت درست کار می‌کند؛ و به
 *  محض اینکه مدیر مقداری را ذخیره کند، همان مقدار جای پیش‌فرض را می‌گیرد —
 *  بدون تغییر کد.
 *
 *  افزودن کلید تازه:
 *    ۱. کلید را در `SETTING_KEYS` اضافه کنید.
 *    ۲. پیش‌فرضش را در `resolveSiteSettings` از siteConfig بخوانید.
 *  پنل مدیریت خودبه‌خود آن را نشان می‌دهد چون فرم تنظیمات روی ردیف‌های جدول
 *  حلقه می‌زند، نه روی فهرست ثابتی در کد.
 * =============================================================================
 */
import "server-only";

import { cache } from "react";

import { db } from "@/db";
import { settings } from "@/db/schema";
import { siteConfig } from "@/config/site";

/** کلیدهایی که سایت عمومی واقعاً مصرف می‌کند */
export const SETTING_KEYS = {
  siteName: "site.name",
  siteTagline: "site.tagline",
  contactPhone: "contact.phone",
  contactPhoneAlt: "contact.phoneAlt",
  contactMobile: "contact.mobile",
  contactEmail: "contact.email",
  contactSalesEmail: "contact.salesEmail",
  contactAddress: "contact.address",
  contactPostalCode: "contact.postalCode",
  contactWorkingHours: "contact.workingHours",
  contactMapUrl: "contact.mapUrl",
  contactGeoLat: "contact.geoLat",
  contactGeoLng: "contact.geoLng",
  seoMetaTitle: "seo.metaTitle",
  seoMetaDescription: "seo.metaDescription",
  featureCart: "features.cart",
  featureOnlinePayment: "features.onlinePayment",
  featureQuickContact: "features.quickContact",
  contactWhatsapp: "contact.whatsapp",
  socialInstagram: "social.instagram",
  socialTelegram: "social.telegram",
  socialLinkedin: "social.linkedin",
  trustEnamadId: "trust.enamadId",
  trustEnamadCode: "trust.enamadCode",
  trustSamandehiUrl: "trust.samandehiUrl",
  trustSamandehiImage: "trust.samandehiImage",
  legalCompanyName: "legal.companyName",
  legalRegistrationNo: "legal.registrationNo",
  legalNationalId: "legal.nationalId",
  legalReturnDays: "legal.returnDays",
  legalReviewed: "legal.reviewed",
} as const;

export type SocialLink = {
  icon: "instagram" | "telegram" | "whatsapp" | "linkedin";
  label: string;
  href: string;
};

export type SiteSettings = {
  name: string;
  tagline: string;
  description: string;
  contact: {
    /** نمایشی — ممکن است ارقام فارسی داشته باشد */
    phones: readonly string[];
    /** قابل شماره‌گیری — فقط ارقام لاتین */
    phonesRaw: readonly string[];
    mobile: string;
    mobileRaw: string;
    email: string;
    salesEmail: string;
    address: string;
    postalCode: string;
    workingHours: string;
    mapUrl: string;
    geo: { lat: number; lng: number };
  };
  /** فقط حساب‌هایی که مدیر واقعاً ثبت کرده؛ خالی یعنی هیچ‌کدام */
  social: SocialLink[];
  /** شماره واتس‌اپ به شکل بین‌المللی بدون + (برای wa.me) — خالی یعنی ثبت نشده */
  whatsappRaw: string;
  trust: {
    enamad: { href: string; image: string } | null;
    samandehi: { href: string; image: string } | null;
  };
  legal: {
    companyName: string;
    registrationNo: string;
    nationalId: string;
    /** مهلت انصراف به روز؛ null یعنی ثبت نشده */
    returnDays: number | null;
    /** مدیر تأیید کرده که متن شرایط بازبینی حقوقی شده — کادر هشدار برداشته می‌شود */
    reviewed: boolean;
  };
  seo: { metaTitle: string; metaDescription: string };
  features: { cart: boolean; onlinePayment: boolean; quickContact: boolean };
};

/** شماره ایرانی را به شکل 98912… برای wa.me برمی‌گرداند؛ ورودی نامعتبر → رشته خالی */
function whatsappNumber(display: string): string {
  const digits = dialable(display, "");
  if (/^09\d{9}$/.test(digits)) return `98${digits.slice(1)}`;
  if (/^989\d{9}$/.test(digits)) return digits;
  if (/^00989\d{9}$/.test(digits)) return digits.slice(2);
  return "";
}

/** فقط نشانی http(s) پذیرفته می‌شود — جلوی javascript: و نشانی ناقص را می‌گیرد */
function safeUrl(value: string): string {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : "";
  } catch {
    return "";
  }
}

/** آیدی تلگرام (@name یا name) یا نشانی کامل را به نشانی t.me تبدیل می‌کند */
function telegramUrl(value: string): string {
  if (!value) return "";
  const handle = value.replace(/^@/, "");
  if (/^[A-Za-z0-9_]{4,64}$/.test(handle)) return `https://t.me/${handle}`;
  return safeUrl(value);
}

/** فقط رشته غیرخالی جایگزین پیش‌فرض می‌شود */
function str(value: unknown, fallback: string): string {
  /*
    عدد هم پذیرفته می‌شود: مقدار jsonb در مسیر pg → drizzle دو بار JSON.parse
    می‌شود، پس رشتهٔ تمام‌رقمی مثل "123456" (شناسهٔ اینماد، شمارهٔ ثبت) به شکل
    عدد می‌رسد و بی‌صدا دور ریخته می‌شد.
  */
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return typeof value === "string" && value.trim() !== "" ? value.trim() : fallback;
}

function bool(value: unknown, fallback: boolean): boolean {
  if (typeof value === "boolean") return value;
  if (value === "true") return true;
  if (value === "false") return false;
  return fallback;
}

/** عدد معتبر جایگزین پیش‌فرض می‌شود؛ رشته هم پذیرفته می‌شود چون فرم تنظیمات متن ذخیره می‌کند */
function num(value: unknown, fallback: number): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value.trim());
    if (Number.isFinite(n)) return n;
  }
  return fallback;
}

/** حذف هر چیزی جز رقم — برای ساخت نسخه قابل شماره‌گیری از شماره نمایشی */
function dialable(display: string, fallback: string): string {
  const digits = display
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/\D/g, "");
  return digits || fallback;
}

/** ترکیب ردیف‌های پایگاه داده با پیش‌فرض‌های config */
export function resolveSiteSettings(rows: { key: string; value: unknown }[]): SiteSettings {
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const get = (key: string) => map.get(key);

  const phoneDisplay = str(get(SETTING_KEYS.contactPhone), siteConfig.contact.phones[0]);
  const mobileDisplay = str(get(SETTING_KEYS.contactMobile), siteConfig.contact.mobile);

  // شماره دوم اختیاری است و فقط از تنظیمات می‌آید (config پیش‌فرضی برایش
  // ندارد). خالی که باشد از فهرست حذف می‌شود، یعنی شرکتی که یک خط تلفن دارد
  // شماره جانشین نمایش نمی‌دهد.
  const phoneAltDisplay = str(get(SETTING_KEYS.contactPhoneAlt), "");
  const phonesDisplay = [phoneDisplay, ...(phoneAltDisplay ? [phoneAltDisplay] : [])];
  const phonesRaw = phonesDisplay.map((p) => dialable(p, siteConfig.contact.phonesRaw[0]));

  return {
    name: str(get(SETTING_KEYS.siteName), siteConfig.name),
    tagline: str(get(SETTING_KEYS.siteTagline), siteConfig.tagline),
    description: str(get(SETTING_KEYS.seoMetaDescription), siteConfig.description),
    contact: {
      phones: phonesDisplay,
      phonesRaw,
      mobile: mobileDisplay,
      mobileRaw: dialable(mobileDisplay, siteConfig.contact.mobileRaw),
      email: str(get(SETTING_KEYS.contactEmail), siteConfig.contact.email),
      salesEmail: str(get(SETTING_KEYS.contactSalesEmail), siteConfig.contact.salesEmail),
      address: str(get(SETTING_KEYS.contactAddress), siteConfig.contact.address),
      postalCode: str(get(SETTING_KEYS.contactPostalCode), siteConfig.contact.postalCode),
      workingHours: str(get(SETTING_KEYS.contactWorkingHours), siteConfig.contact.workingHours),
      mapUrl: str(get(SETTING_KEYS.contactMapUrl), siteConfig.contact.mapUrl),
      geo: {
        lat: num(get(SETTING_KEYS.contactGeoLat), siteConfig.contact.geo.lat),
        lng: num(get(SETTING_KEYS.contactGeoLng), siteConfig.contact.geo.lng),
      },
    },
    social: buildSocial(get),
    whatsappRaw: whatsappNumber(str(get(SETTING_KEYS.contactWhatsapp), "")),
    trust: buildTrust(get),
    legal: buildLegal(get),
    seo: {
      metaTitle: str(
        get(SETTING_KEYS.seoMetaTitle),
        `${siteConfig.name} | ${siteConfig.tagline}`,
      ),
      metaDescription: str(get(SETTING_KEYS.seoMetaDescription), siteConfig.description),
    },
    features: {
      // پیش‌فرض true است چون سبد استعلام روی سایت فعال و در حال کار است
      cart: bool(get(SETTING_KEYS.featureCart), true),
      // پرداخت آنلاین پیش‌فرض خاموش است؛ کلید درگاه هم جداگانه لازم است
      onlinePayment: bool(get(SETTING_KEYS.featureOnlinePayment), false),
      quickContact: bool(get(SETTING_KEYS.featureQuickContact), true),
    },
  };
}

type Getter = (key: string) => unknown;

function buildSocial(get: Getter): SocialLink[] {
  const links: SocialLink[] = [];
  const instagram = safeUrl(str(get(SETTING_KEYS.socialInstagram), ""));
  const telegram = telegramUrl(str(get(SETTING_KEYS.socialTelegram), ""));
  const whatsapp = whatsappNumber(str(get(SETTING_KEYS.contactWhatsapp), ""));
  const linkedin = safeUrl(str(get(SETTING_KEYS.socialLinkedin), ""));

  if (instagram) links.push({ icon: "instagram", label: "اینستاگرام", href: instagram });
  if (telegram) links.push({ icon: "telegram", label: "تلگرام", href: telegram });
  if (whatsapp) links.push({ icon: "whatsapp", label: "واتس‌اپ", href: `https://wa.me/${whatsapp}` });
  if (linkedin) links.push({ icon: "linkedin", label: "لینکدین", href: linkedin });
  return links;
}

function buildTrust(get: Getter): SiteSettings["trust"] {
  const enamadId = str(get(SETTING_KEYS.trustEnamadId), "").replace(/\D/g, "");
  const enamadCode = str(get(SETTING_KEYS.trustEnamadCode), "").replace(/[^A-Za-z0-9]/g, "");
  const samandehiHref = safeUrl(str(get(SETTING_KEYS.trustSamandehiUrl), ""));
  const samandehiImage = safeUrl(str(get(SETTING_KEYS.trustSamandehiImage), ""));

  const query = `id=${enamadId}&Code=${enamadCode}`;
  return {
    enamad:
      enamadId && enamadCode
        ? {
            href: `https://trustseal.enamad.ir/?${query}`,
            image: `https://trustseal.enamad.ir/logo.aspx?${query}`,
          }
        : null,
    samandehi: samandehiHref && samandehiImage ? { href: samandehiHref, image: samandehiImage } : null,
  };
}

function buildLegal(get: Getter): SiteSettings["legal"] {
  const companyName = str(get(SETTING_KEYS.legalCompanyName), "");
  const registrationNo = str(get(SETTING_KEYS.legalRegistrationNo), "");
  const nationalId = str(get(SETTING_KEYS.legalNationalId), "");
  const days = num(dialable(str(get(SETTING_KEYS.legalReturnDays), ""), ""), NaN);
  const returnDays = Number.isFinite(days) && days > 0 ? Math.round(days) : null;

  return {
    companyName,
    registrationNo,
    nationalId,
    returnDays,
    reviewed: bool(get(SETTING_KEYS.legalReviewed), false),
  };
}

/**
 * تنظیمات سایت.
 *
 * با `cache()` در طول یک رندر فقط یک‌بار کوئری می‌خورد. اگر پایگاه داده در
 * دسترس نباشد (مثلاً هنگام build روی محیطی بدون DB) به‌جای خطا، پیش‌فرض‌های
 * config برمی‌گردد تا صفحه‌ها همچنان تولید شوند.
 */
export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  try {
    const rows = await db.select({ key: settings.key, value: settings.value }).from(settings);
    return resolveSiteSettings(rows);
  } catch (error) {
    // نبودِ پایگاه داده نباید کل سایت را از کار بیندازد؛ تنظیمات به پیش‌فرض
    // ثابتِ config برمی‌گردد. اما خطا باید در لاگ بماند وگرنه قطعی دیده نمی‌شود.
    console.error("[settings] خواندن تنظیمات سایت ناموفق بود:", error);
    /*
      فقط هنگام build (که ممکن است دیتابیس در دسترس نباشد) به پیش‌فرض برمی‌گردیم. در اجرای
      واقعی، پیش‌فرض‌ها شمارهٔ تلفن و نشانیِ جانشین‌اند؛ اگر بی‌صدا برگردانده شوند، صفحهٔ
      ISR با اطلاعات ساختگی کش می‌شود. با پرتاب خطا، Next همان نسخهٔ سالمِ قبلی را نگه می‌دارد.
    */
    if (process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build") {
      throw error;
    }
    return resolveSiteSettings([]);
  }
});
