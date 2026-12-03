/**
 * =============================================================================
 *  درگاه زرین‌پال (API نسخهٔ ۴)
 * =============================================================================
 *  فقط دو فراخوان لازم است:
 *
 *    ۱. request — مبلغ و نشانی بازگشت را می‌فرستیم، «Authority» می‌گیریم و
 *       مشتری را به StartPay/{authority} می‌فرستیم.
 *    ۲. verify — پس از بازگشت مشتری، همان مبلغ و Authority را می‌فرستیم. فقط
 *       کد ۱۰۰ (تأیید شد) یا ۱۰۱ (قبلاً تأیید شده) یعنی پول واقعاً رسیده.
 *
 *  پارامتر «Status=OK» در نشانی بازگشت به‌تنهایی هیچ ارزشی ندارد؛ هر کسی
 *  می‌تواند آن را دستی بنویسد. ملاک فقط پاسخ verify است.
 *
 *  تنظیمات (متغیر محیطی):
 *      ZARINPAL_MERCHANT_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
 *      ZARINPAL_SANDBOX=true      ← فقط برای آزمایش؛ در production حذف شود
 *
 *  مبلغ‌ها به تومان (IRT) فرستاده می‌شوند، همان واحدی که سفارش‌ها ذخیره می‌کنند.
 * =============================================================================
 */
import "server-only";

const MERCHANT_ID = (process.env.ZARINPAL_MERCHANT_ID ?? "").trim();
const SANDBOX = process.env.ZARINPAL_SANDBOX === "true";
const HOST = SANDBOX ? "https://sandbox.zarinpal.com" : "https://payment.zarinpal.com";

/** مهلت هر فراخوان — درگاهی که جواب نمی‌دهد نباید مشتری را معطل نگه دارد */
const TIMEOUT_MS = 15_000;

export function zarinpalConfigured(): boolean {
  return /^[0-9a-f-]{36}$/i.test(MERCHANT_ID);
}

type ZarinpalReply = {
  data?: { code?: number; message?: string; authority?: string; ref_id?: number; card_pan?: string } | [];
  errors?: { code?: number; message?: string } | [];
};

async function post(path: string, body: Record<string, unknown>): Promise<ZarinpalReply> {
  const response = await fetch(`${HOST}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ merchant_id: MERCHANT_ID, ...body }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  // زرین‌پال خطاها را هم با بدنهٔ JSON برمی‌گرداند؛ وضعیت HTTP به‌تنهایی کافی نیست
  return (await response.json().catch(() => ({}))) as ZarinpalReply;
}

function dataOf(reply: ZarinpalReply) {
  return Array.isArray(reply.data) ? undefined : reply.data;
}

function errorOf(reply: ZarinpalReply): string {
  const error = Array.isArray(reply.errors) ? undefined : reply.errors;
  return error?.message ?? dataOf(reply)?.message ?? "پاسخ نامعتبر از درگاه";
}

export type RequestResult =
  | { ok: true; authority: string; redirectUrl: string }
  | { ok: false; error: string };

export async function requestPayment(input: {
  amount: number;
  description: string;
  callbackUrl: string;
  mobile?: string;
}): Promise<RequestResult> {
  if (!zarinpalConfigured()) return { ok: false, error: "درگاه پرداخت تنظیم نشده است." };

  try {
    const reply = await post("/pg/v4/payment/request.json", {
      amount: input.amount,
      currency: "IRT",
      description: input.description.slice(0, 255),
      callback_url: input.callbackUrl,
      ...(input.mobile ? { metadata: { mobile: input.mobile } } : {}),
    });
    const data = dataOf(reply);
    if (data?.code === 100 && data.authority) {
      return {
        ok: true,
        authority: data.authority,
        redirectUrl: `${HOST}/pg/StartPay/${encodeURIComponent(data.authority)}`,
      };
    }
    return { ok: false, error: errorOf(reply) };
  } catch (error) {
    console.error("[zarinpal] request failed:", error);
    return { ok: false, error: "ارتباط با درگاه برقرار نشد." };
  }
}

export type VerifyResult =
  | { ok: true; refId: string; cardPan: string | null; raw: unknown }
  | { ok: false; error: string; raw: unknown };

export async function verifyPayment(input: { amount: number; authority: string }): Promise<VerifyResult> {
  if (!zarinpalConfigured()) return { ok: false, error: "درگاه پرداخت تنظیم نشده است.", raw: null };

  try {
    const reply = await post("/pg/v4/payment/verify.json", {
      amount: input.amount,
      authority: input.authority,
    });
    const data = dataOf(reply);
    // ۱۰۰: همین حالا تأیید شد · ۱۰۱: پیش‌تر تأیید شده بود (بازگشت تکراری)
    if ((data?.code === 100 || data?.code === 101) && data.ref_id) {
      return { ok: true, refId: String(data.ref_id), cardPan: data.card_pan ?? null, raw: reply };
    }
    return { ok: false, error: errorOf(reply), raw: reply };
  } catch (error) {
    console.error("[zarinpal] verify failed:", error);
    return { ok: false, error: "ارتباط با درگاه برقرار نشد.", raw: null };
  }
}
