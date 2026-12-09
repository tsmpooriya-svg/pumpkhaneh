/**
 * فرستادن یک رویداد قیف فروش از مرورگر به /api/event.
 *
 * هرگز خطا پرتاب نمی‌کند و منتظر جواب نمی‌ماند: آمار نباید هیچ کلیکی را کند یا
 * خراب کند. sendBeacon حتی وقتی کلیک صفحه را عوض می‌کند (مثل زدن روی tel:)
 * درخواست را می‌فرستد.
 */
export type TrackedEvent = "cart_add" | "contact_click";

export function trackEvent(name: TrackedEvent, detail: string): void {
  if (typeof window === "undefined") return;
  try {
    const body = JSON.stringify({ name, detail, path: window.location.pathname });
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/event", new Blob([body], { type: "application/json" }));
      return;
    }
    void fetch("/api/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // آمار هیچ‌وقت نباید کار اصلی را بشکند
  }
}

/** کانال تماس یک پیوند، یا null اگر پیوند تماس نیست */
export function contactChannel(href: string): "tel" | "whatsapp" | "telegram" | "email" | "sms" | null {
  const h = href.trim().toLowerCase();
  if (h.startsWith("tel:")) return "tel";
  if (h.startsWith("sms:")) return "sms";
  if (h.startsWith("mailto:")) return "email";
  if (/^(https?:\/\/)?(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)\//.test(h) || h.startsWith("whatsapp:")) {
    return "whatsapp";
  }
  if (/^(https?:\/\/)?(t\.me|telegram\.me)\//.test(h) || h.startsWith("tg:")) return "telegram";
  return null;
}
