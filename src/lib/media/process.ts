import "server-only";

import sharp, { type Metadata } from "sharp";

import { detectBackdrop, type Backdrop } from "./backdrop";
import { removeBackdrop } from "./cutout";

/**
 * اعتبارسنجی و بهینه‌سازی تصویر آپلودشده.
 *
 * ترتیب کار عمداً «اول اعتبارسنجی، بعد پردازش، بعد نوشتن» است: تا وقتی هر سه
 * مرحله موفق نشده‌اند هیچ فایلی در مسیر نهایی و هیچ رکوردی در پایگاه داده ساخته
 * نمی‌شود.
 */

/** SVG عمداً پذیرفته نمی‌شود: می‌تواند اسکریپت داشته باشد و CSP فعلی هم آن را مسدود می‌کند. */
const ALLOWED = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
} as const;

export type AllowedMime = keyof typeof ALLOWED;

/** عرض دارایی تحویلی. next/image بر اساس sizes از همین منبع، نسخه‌های کوچک‌تر می‌سازد. */
const DISPLAY_WIDTH = 1600;
const DISPLAY_QUALITY = 82;

const DEFAULT_MAX_MB = 8;

/*
  سقف پیکسل تصویر ورودی.

  سقف حجم بایت به‌تنهایی کافی نیست: یک PNG تک‌رنگِ ۴۳۶ کیلوبایتی می‌تواند
  ۱۴۴ مگاپیکسل باز شود و صدها مگابایت حافظه بگیرد. سقف پیش‌فرض خود libvips
  (~۲۶۸ مگاپیکسل) برای این کاربرد بسیار بالاست.

  چرا ۴۰ مگاپیکسل: نسخهٔ تحویلی فقط ۱۶۰۰ پیکسل عرض دارد، و هر عکس محصولِ
  واقعی که زیر سقف ۸ مگابایت جا شود بسیار کوچک‌تر از این است (یک دوربین
  ۵۰ مگاپیکسلی هم در JPEG معمولاً از ۸ مگابایت رد می‌شود). پس این سقف هیچ
  عکس واقعی‌ای را رد نمی‌کند، ولی مصرف حافظهٔ بدترین حالت را از حدود یک
  گیگابایت به حدود ۱۶۰ مگابایت می‌آورد.
*/
const MAX_INPUT_PIXELS = 40_000_000;

export function maxInputPixels(): number {
  return MAX_INPUT_PIXELS;
}

export function maxUploadBytes(): number {
  const raw = Number(process.env.MEDIA_MAX_UPLOAD_MB);
  const mb = Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_MAX_MB;
  return Math.round(mb * 1024 * 1024);
}

export function maxUploadMb(): number {
  return Math.round(maxUploadBytes() / (1024 * 1024));
}

/**
 * تشخیص نوع از روی بایت‌های ابتدایی فایل، نه از روی هدر Content-Type که کلاینت
 * می‌فرستد و قابل جعل است.
 */
export function sniffMime(buffer: Buffer): AllowedMime | null {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "image/jpeg";
  if (
    buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47 &&
    buffer[4] === 0x0d && buffer[5] === 0x0a && buffer[6] === 0x1a && buffer[7] === 0x0a
  ) return "image/png";
  if (buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP") {
    return "image/webp";
  }
  return null;
}

export function extensionFor(mime: AllowedMime): string {
  return ALLOWED[mime];
}

export type ProcessedImage = {
  mime: AllowedMime;
  originalExtension: string;
  /** بایت‌های اصلی، دست‌نخورده — نسخهٔ مادر برای ساخت دوبارهٔ نسخه‌ها در آینده */
  original: Buffer;
  /** نسخهٔ تحویلی webp */
  display: Buffer;
  /** ابعاد همان نسخهٔ تحویلی — نه تصویر اصلی؛ این‌ها فایلی را توصیف می‌کنند که url به آن اشاره دارد */
  width: number;
  height: number;
  /**
   * وضعیت پس‌زمینه:
   *   cut   — برداشته شد؛ تصویر شفاف است و مستقیم روی قاب می‌نشیند
   *   light — برداشته نشد ولی روشن است؛ با ترکیب multiply پنهان می‌شود
   *   dark  — هیچ‌کدام؛ تصویر همان‌طور که هست نمایش داده می‌شود
   */
  backdrop: Backdrop;
};

export class MediaValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MediaValidationError";
  }
}

export async function processUpload(buffer: Buffer): Promise<ProcessedImage> {
  if (buffer.length === 0) throw new MediaValidationError("فایل خالی است.");
  if (buffer.length > maxUploadBytes()) {
    throw new MediaValidationError(`حجم فایل بیش از ${maxUploadMb()} مگابایت است.`);
  }

  const mime = sniffMime(buffer);
  if (!mime) {
    throw new MediaValidationError("فقط تصویر JPEG، PNG یا WebP پذیرفته می‌شود.");
  }

  // متادیتا هم نوع را تأیید می‌کند و هم فایل‌های خراب را رد می‌کند
  let meta: Metadata;
  try {
    meta = await sharp(buffer).metadata();
  } catch {
    throw new MediaValidationError("فایل تصویر معتبر نیست یا خراب است.");
  }

  const format = meta.format;
  if (format !== "jpeg" && format !== "png" && format !== "webp") {
    throw new MediaValidationError("فقط تصویر JPEG، PNG یا WebP پذیرفته می‌شود.");
  }
  if (!meta.width || !meta.height) {
    throw new MediaValidationError("ابعاد تصویر قابل تشخیص نیست.");
  }

  /*
    رد کردن پیش از رمزگشایی: metadata فقط هدر را می‌خواند، پس اینجا هنوز هیچ
    پیکسلی باز نشده است. همین بررسی است که جلوی «بمب فشرده‌سازی» را می‌گیرد.
  */
  if (meta.width * meta.height > MAX_INPUT_PIXELS) {
    throw new MediaValidationError(
      `ابعاد تصویر بیش از حد مجاز است (حداکثر ${Math.round(MAX_INPUT_PIXELS / 1_000_000)} مگاپیکسل).`,
    );
  }

  let display: Buffer;
  let displayWidth: number;
  let displayHeight: number;
  try {
    // resolveWithObject ابعاد خروجی را بدون رمزگشایی دوباره برمی‌گرداند
    // سقف در سطح decoder هم اعمال می‌شود: اگر هدر ابعاد را کمتر از واقعیت
    // گزارش کند، libvips خودش متوقف می‌شود و بررسی بالا دور زده نمی‌شود.
    const rendered = await sharp(buffer, { limitInputPixels: MAX_INPUT_PIXELS })
      .rotate() // اعمال جهت EXIF پیش از حذف متادیتا
      .resize({ width: DISPLAY_WIDTH, withoutEnlargement: true })
      .webp({ quality: DISPLAY_QUALITY })
      .toBuffer({ resolveWithObject: true });
    display = rendered.data;
    displayWidth = rendered.info.width;
    displayHeight = rendered.info.height;
  } catch {
    throw new MediaValidationError("پردازش تصویر ناموفق بود.");
  }

  /*
    اول تلاش می‌کنیم پس‌زمینه را واقعاً برداریم؛ نتیجه‌اش از هر ترفند ترکیبی
    بهتر است، چون تصویر شفاف روی هر زمینه‌ای می‌نشیند. removeBackdrop خودش
    محافظه‌کار است و اگر مطمئن نباشد دست نمی‌زند — آن‌وقت به همان راه قبلی
    برمی‌گردیم و فقط روشن یا تیره بودن پس‌زمینه را ثبت می‌کنیم.
  */
  const cut = await removeBackdrop(display, DISPLAY_QUALITY);
  let backdrop: Backdrop;
  if (cut.removed) {
    display = cut.data;
    backdrop = "cut";
  } else {
    backdrop = await detectBackdrop(display);
  }

  return {
    mime,
    originalExtension: extensionFor(mime),
    original: buffer,
    display,
    width: displayWidth,
    height: displayHeight,
    backdrop,
  };
}

/**
 * نسخهٔ سبک‌تر برای پیوست تیکت.
 *
 * عکس گفت‌وگو نباید مثل تصویر محصول پس‌زمینه‌برداری شود؛ اسکرین‌شات و عکس
 * فاکتور باید دقیقاً همان چیزی بماند که کاربر فرستاده است. فقط جهت EXIF، اندازه
 * و فرمت تحویلی بهینه می‌شوند.
 */
export type TicketImage = {
  display: Buffer;
  width: number;
  height: number;
};

export async function processTicketImage(buffer: Buffer): Promise<TicketImage> {
  if (buffer.length === 0) throw new MediaValidationError("فایل خالی است.");
  if (buffer.length > maxUploadBytes()) {
    throw new MediaValidationError(`حجم فایل بیش از ${maxUploadMb()} مگابایت است.`);
  }

  const mime = sniffMime(buffer);
  if (!mime) throw new MediaValidationError("فقط تصویر JPEG، PNG یا WebP پذیرفته می‌شود.");

  let meta: Metadata;
  try {
    meta = await sharp(buffer).metadata();
  } catch {
    throw new MediaValidationError("فایل تصویر معتبر نیست یا خراب است.");
  }
  if (!meta.width || !meta.height || meta.width * meta.height > MAX_INPUT_PIXELS) {
    throw new MediaValidationError("ابعاد تصویر بیش از حد مجاز است.");
  }

  try {
    const rendered = await sharp(buffer, { limitInputPixels: MAX_INPUT_PIXELS })
      .rotate()
      .resize({ width: 1400, withoutEnlargement: true })
      .webp({ quality: 84 })
      .toBuffer({ resolveWithObject: true });
    return { display: rendered.data, width: rendered.info.width, height: rendered.info.height };
  } catch {
    throw new MediaValidationError("پردازش تصویر ناموفق بود.");
  }
}

/**
 * نوع‌های امنِ پیوست گفت‌وگو. فایل‌های اجرایی، SVG و HTML عمداً در این فهرست
 * نیستند؛ چون نشانی پیوست در صفحهٔ گفتگو به‌صورت عمومی قابل درخواست است.
 */
const TICKET_MIME_BY_EXTENSION: Record<string, string> = {
  pdf: "application/pdf",
  txt: "text/plain",
  csv: "text/csv",
  json: "application/json",
  zip: "application/zip",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  webm: "audio/webm",
  ogg: "audio/ogg",
  oga: "audio/ogg",
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  mp4: "audio/mp4",
  wav: "audio/wav",
};

const TICKET_MIME_BY_DECLARATION: Record<string, string> = {
  "application/pdf": "application/pdf",
  "text/plain": "text/plain",
  "text/csv": "text/csv",
  "application/json": "application/json",
  "application/zip": "application/zip",
  "application/x-zip-compressed": "application/zip",
  "application/msword": "application/msword",
  "application/vnd.ms-excel": "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "audio/webm": "audio/webm",
  "audio/ogg": "audio/ogg",
  "audio/mpeg": "audio/mpeg",
  "audio/mp4": "audio/mp4",
  "audio/wav": "audio/wav",
  "audio/x-wav": "audio/wav",
};

export type TicketAttachmentDescriptor = {
  kind: "file" | "audio" | "image";
  mimeType: string;
  extension: string;
};

function hasBytes(buffer: Buffer, bytes: number[], offset = 0): boolean {
  return bytes.every((byte, index) => buffer[offset + index] === byte);
}

function hasAscii(buffer: Buffer, text: string, offset = 0): boolean {
  return buffer.toString("ascii", offset, offset + text.length) === text;
}

function looksLikeTicketAttachment(buffer: Buffer, mimeType: string): boolean {
  if (mimeType === "application/pdf") return hasAscii(buffer, "%PDF-");
  if (mimeType === "application/zip" || mimeType.includes("openxml")) return hasBytes(buffer, [0x50, 0x4b, 0x03, 0x04]);
  if (mimeType === "application/msword" || mimeType === "application/vnd.ms-excel") {
    return hasBytes(buffer, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
  }
  if (mimeType === "audio/webm") return hasBytes(buffer, [0x1a, 0x45, 0xdf, 0xa3]);
  if (mimeType === "audio/ogg") return hasAscii(buffer, "OggS");
  if (mimeType === "audio/mp4") return hasAscii(buffer, "ftyp", 4);
  if (mimeType === "audio/wav") return hasAscii(buffer, "RIFF") && hasAscii(buffer, "WAVE", 8);
  if (mimeType === "audio/mpeg") return hasAscii(buffer, "ID3") || (buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0);
  if (mimeType === "text/plain" || mimeType === "text/csv" || mimeType === "application/json") return !buffer.subarray(0, Math.min(buffer.length, 4096)).includes(0);
  return false;
}

/** اعتبارسنجی اولیهٔ فایل‌های قابل ارسال در تیکت، بدون اعتماد به MIME کلاینت. */
export function describeTicketAttachment(buffer: Buffer, declaredMime: string, filename: string): TicketAttachmentDescriptor {
  if (buffer.length === 0) throw new MediaValidationError("فایل خالی است.");
  if (buffer.length > maxUploadBytes()) {
    throw new MediaValidationError(`حجم فایل بیش از ${maxUploadMb()} مگابایت است.`);
  }

  const imageMime = sniffMime(buffer);
  if (imageMime) return { kind: "image", mimeType: "image/webp", extension: "webp" };

  const extension = filename.split(".").pop()?.toLowerCase() ?? "";
  const normalizedDeclared = declaredMime.toLowerCase().split(";", 1)[0].trim();
  const mimeType = TICKET_MIME_BY_DECLARATION[normalizedDeclared] ?? TICKET_MIME_BY_EXTENSION[extension];
  if (!mimeType || !looksLikeTicketAttachment(buffer, mimeType)) {
    throw new MediaValidationError("این نوع فایل برای گفت‌وگو پشتیبانی نمی‌شود.");
  }

  const resolvedExtension = Object.entries(TICKET_MIME_BY_EXTENSION).find(([, mime]) => mime === mimeType)?.[0] ?? extension;
  return {
    kind: mimeType.startsWith("audio/") ? "audio" : "file",
    mimeType,
    extension: resolvedExtension,
  };
}
