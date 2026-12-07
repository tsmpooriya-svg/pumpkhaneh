/**
 * گفت‌وگوی یک تیکت به شکل پیام‌های رفت‌وبرگشت.
 * ساختار از 21st.dev «Support Inbox» (infiniterraetincelle): پیام طرف مقابل
 * کنار، پیام خودِ بیننده با رنگ پررنگ‌تر در سمت دیگر.
 */
import { cn, formatDateTime } from "@/lib/utils";
import type { TicketMessage } from "@/modules/support/queries";

export function TicketThread({ messages, viewer }: { messages: TicketMessage[]; viewer: "customer" | "staff" }) {
  return (
    <ol className="space-y-4">
      {messages.map((message) => {
        const mine = (viewer === "customer") === (message.author === "CUSTOMER");
        const who =
          message.author === "CUSTOMER"
            ? viewer === "customer" ? "شما" : "مشتری"
            : viewer === "staff" && message.staffName ? message.staffName : "پشتیبانی پمپ خانه";
        return (
          <li key={message.id} className={cn("flex", mine ? "justify-start" : "justify-end")}>
            <div className="max-w-[min(36rem,88%)]">
              <div
                className={cn(
                  "whitespace-pre-line break-words rounded-2xl border px-4 py-3 text-sm leading-7",
                  mine
                    ? "rounded-ss-md border-[var(--border-brand)] bg-[var(--brand-soft)] text-[var(--fg-primary)]"
                    : "rounded-se-md border-[var(--border-subtle)] bg-[var(--bg-elev-2)] text-[var(--fg-secondary)]",
                )}
              >
                {message.body}
              </div>
              <p className={cn("mt-1.5 px-1 text-micro text-[var(--fg-subtle)]", !mine && "text-end")}>
                {who} · <span className="num">{formatDateTime(message.createdAt)}</span>
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
