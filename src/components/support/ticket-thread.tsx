"use client";

/**
 * گفت‌وگوی یک تیکت به شکل پیام‌های رفت‌وبرگشت.
 * ساختار از 21st.dev «Support Inbox» الهام گرفته شده: حباب‌های خوانا،
 * پیوست‌های تصویری، هویت فرستنده و تاریخ جمع‌وجور کنار وضعیت ارسال.
 */
import Image from "next/image";
import * as React from "react";

import { MessageBody } from "@/components/support/message-body";
import { cn, formatDate, formatTime, toFaDigits } from "@/lib/utils";
import type { TicketMessage, TicketReplyTarget } from "@/modules/support/queries";

type TicketThreadProps = {
  messages: TicketMessage[];
  viewer: "customer" | "staff";
  onReply?: (message: TicketReplyTarget) => void;
  replyToMessageId?: string | null;
  /** روی پس‌زمینهٔ شیدر (فقط چت مشتری): سطح‌ها مات‌تر و متن‌های کم‌رنگ داخل قرص برای خوانایی */
  immersive?: boolean;
};

export function TicketThread({ messages, viewer, onReply, replyToMessageId, immersive = false }: TicketThreadProps) {
  return (
    <ol className="space-y-3 sm:space-y-4" aria-label="گفت‌وگوی تیکت" role="log" aria-live="polite">
      {messages.map((message, index) => {
        const mine = (viewer === "customer") === (message.author === "CUSTOMER");
        const showDate = index === 0 || formatDate(messages[index - 1]?.createdAt) !== formatDate(message.createdAt);
        const who =
          message.author === "CUSTOMER"
            ? viewer === "customer" ? "شما" : "مشتری"
            : message.staffName || "پشتیبانی";

        return (
          <React.Fragment key={message.id}>
            {showDate && (
              <li className={cn("flex items-center gap-3 py-1 text-micro text-[var(--fg-subtle)]", immersive && "text-[var(--fg-secondary)]")} aria-hidden>
                <span className={cn("h-px flex-1 bg-[var(--border-hairline)]", immersive && "bg-[color-mix(in_oklab,var(--fg-primary)_18%,transparent)]")} />
                <time dateTime={new Date(message.createdAt).toISOString()} dir="rtl" style={{ direction: "rtl", fontFamily: "inherit" }} className={cn("num whitespace-nowrap", immersive && "rounded-full bg-[color-mix(in_oklab,var(--bg-base)_78%,transparent)] px-3 py-1 backdrop-blur-sm")}>{formatDate(message.createdAt)}</time>
                <span className={cn("h-px flex-1 bg-[var(--border-hairline)]", immersive && "bg-[color-mix(in_oklab,var(--fg-primary)_18%,transparent)]")} />
              </li>
            )}
            <li className={cn("group flex items-end gap-1.5 sm:gap-2", mine ? "justify-start" : "justify-end")}>
              {mine && <Avatar author={message.author} />}
              <div
                className={cn(
                  "flex min-w-0 max-w-[calc(100%-2.5rem)] flex-col sm:max-w-[min(38rem,86%)]",
                  mine ? "items-start" : "items-end",
                )}
              >
                <div
                  className={cn(
                    "mb-1 w-full px-1 text-micro text-[var(--fg-subtle)]",
                    mine ? "text-start" : "text-end",
                  )}
                >
                  <span className={cn("font-medium text-[var(--fg-secondary)]", immersive && "inline-block rounded-full bg-[color-mix(in_oklab,var(--bg-base)_72%,transparent)] px-2.5 py-0.5 text-[var(--fg-primary)] backdrop-blur-sm")}>{who}</span>
                </div>
                {(message.body || message.attachments.length > 0) && (
                  <div className="flex w-full items-end justify-start gap-2" dir={mine ? "rtl" : "ltr"}>
                    <div
                      className={cn(
                        "w-fit max-w-full rounded-2xl border px-3.5 py-2.5 shadow-[var(--shadow-xs)] sm:px-4 sm:py-3 transition-[border-color,background-color,box-shadow,transform]",
                        mine ? "rounded-ss-md" : "rounded-se-md",
                        replyToMessageId === message.id && "-translate-y-0.5 ring-2 ring-[var(--brand-ring)]",
                        message.author === "STAFF"
                          ? immersive
                            ? "border-[var(--border-brand)] bg-[color-mix(in_oklab,var(--brand)_18%,var(--bg-elev-1))] text-[var(--fg-primary)] shadow-[0_10px_28px_-12px_color-mix(in_oklab,var(--brand)_50%,transparent)]"
                            : "border-[color-mix(in_oklab,var(--border-brand)_85%,transparent)] bg-[var(--brand-soft)] text-[var(--fg-primary)] shadow-[0_8px_24px_color-mix(in_oklab,var(--brand)_10%,transparent)]"
                          : immersive
                            ? "border-[var(--border-default)] bg-[var(--bg-elev-2)] text-[var(--fg-primary)] shadow-[var(--shadow-sm)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-elev-2)] text-[var(--fg-secondary)]",
                      )}
                      dir="rtl"
                    >
                      {message.replyTo && <ReplyQuote reply={message.replyTo} viewer={viewer} />}
                      {message.body && <MessageBody text={message.body} className="px-0.5 text-sm leading-7" />}
                      {message.attachments.length > 0 && (
                        <div className={cn("flex flex-wrap gap-2", message.body && "mt-3 border-t border-[color-mix(in_oklab,var(--border-subtle)_65%,transparent)] pt-3")}>
                          {message.attachments.map((attachment) => {
                            if (attachment.mimeType.startsWith("image/")) {
                              return (
                                <a
                                  key={attachment.id}
                                  href={attachment.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="group block overflow-hidden rounded-xl border border-[color-mix(in_oklab,var(--border-default)_70%,transparent)] bg-[var(--bg-inset)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]"
                                  aria-label={`باز کردن ${attachment.filename}`}
                                >
                                  <Image
                                    src={attachment.url}
                                    alt={attachment.filename}
                                    width={Math.min(attachment.width ?? 360, 360)}
                                    height={Math.min(attachment.height ?? 240, 240)}
                                    unoptimized
                                    className="max-h-64 w-auto max-w-full object-cover transition-[filter] group-hover:brightness-110"
                                  />
                                </a>
                              );
                            }

                            if (attachment.mimeType.startsWith("audio/")) {
                              return (
                                <div key={attachment.id} className="flex w-full min-w-0 sm:w-auto sm:min-w-[15rem] max-w-full flex-col gap-2 rounded-xl border border-[color-mix(in_oklab,var(--border-default)_70%,transparent)] bg-[var(--bg-inset)] p-2.5">
                                  <div className="flex items-center gap-2 text-micro text-[var(--fg-muted)]">
                                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--brand-soft)] text-[var(--brand)]" aria-hidden><WaveformIcon /></span>
                                    <span className="min-w-0 truncate">{attachment.filename}</span>
                                  </div>
                                  <audio controls preload="metadata" src={attachment.url} className="h-9 w-full max-w-[20rem]" aria-label={`پخش ${attachment.filename}`} />
                                </div>
                              );
                            }

                            return (
                              <a
                                key={attachment.id}
                                href={attachment.url}
                                target="_blank"
                                rel="noreferrer"
                                download={attachment.filename}
                                className="flex w-full min-w-0 sm:w-auto sm:min-w-[15rem] max-w-full items-center gap-3 rounded-xl border border-[color-mix(in_oklab,var(--border-default)_70%,transparent)] bg-[var(--bg-inset)] px-3 py-2.5 transition-[background-color,border-color] hover:border-[var(--border-brand)] hover:bg-[var(--brand-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]"
                                aria-label={`باز کردن ${attachment.filename}`}
                              >
                                <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-[var(--border-subtle)] text-[var(--brand)]" aria-hidden><FileIcon /></span>
                                <span className="min-w-0 flex-1 text-start">
                                  <span className="block truncate text-micro font-medium text-[var(--fg-primary)]">{attachment.filename}</span>
                                  <span className="mt-0.5 block text-micro text-[var(--fg-subtle)]">{toFaDigits(formatBytes(attachment.sizeBytes))}</span>
                                </span>
                                <DownloadIcon />
                              </a>
                            );
                          })}
                        </div>
                      )}
                    </div>
                    {onReply && (
                      <button
                        type="button"
                        onClick={() => onReply(message)}
                        aria-label={`پاسخ به پیام ${who}`}
                        aria-pressed={replyToMessageId === message.id}
                        className={cn(
                          "mb-0.5 inline-grid size-8 shrink-0 place-items-center rounded-full border text-[var(--fg-subtle)] transition-[background-color,border-color,color,opacity] hover:border-[var(--border-brand)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)]",
                          replyToMessageId === message.id
                            ? "border-[var(--border-brand)] bg-[var(--brand-soft)] text-[var(--brand)]"
                            : immersive
                            ? "border-[var(--border-default)] bg-[var(--bg-elev-2)]"
                            : "border-[var(--border-subtle)] bg-[color-mix(in_oklab,var(--bg-elev-1)_70%,transparent)]",
                        )}
                      >
                        <ReplyIcon />
                      </button>
                    )}
                  </div>
                )}
                <div className={cn("mt-1 flex w-full items-center px-1", !mine && "justify-end")} dir="rtl">
                  <p className={cn("flex items-center gap-1 text-micro text-[color-mix(in_oklab,var(--fg-subtle)_78%,var(--fg-secondary))]", immersive && "rounded-full bg-[color-mix(in_oklab,var(--bg-base)_72%,transparent)] px-2 py-0.5 text-[var(--fg-muted)] backdrop-blur-sm")}>
                    <span>ارسال شد</span>
                    <span aria-hidden> - </span>
                    <time dateTime={new Date(message.createdAt).toISOString()} dir="ltr" className="num whitespace-nowrap">{formatTime(message.createdAt)}</time>
                  </p>
                </div>
              </div>
              {!mine && <Avatar author={message.author} />}
            </li>
          </React.Fragment>
        );
      })}
    </ol>
  );
}

function ReplyQuote({ reply, viewer }: { reply: TicketReplyTarget; viewer: TicketThreadProps["viewer"] }) {
  const label = reply.author === "STAFF" ? reply.staffName || "پشتیبانی" : viewer === "customer" ? "شما" : "مشتری";
  return (
    <div className="mb-2 rounded-xl border-s-2 border-[var(--brand)] bg-[color-mix(in_oklab,var(--bg-inset)_55%,transparent)] px-3 py-2">
      <p className="text-micro font-medium text-[var(--brand-text)]">در پاسخ به {label}</p>
      <MessageBody text={reply.body || "پیوست"} className="clamp-2 mt-1 text-micro leading-5 text-[var(--fg-muted)]" />
    </div>
  );
}

function ReplyIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M9 15 4 10l5-5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 10h9a7 7 0 0 1 7 7v2" strokeLinecap="round" />
    </svg>
  );
}

function FileIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
      <path d="M7 3.75h7l3 3V20.25H7z" strokeLinejoin="round" />
      <path d="M14 3.75v3h3M9.5 11h5M9.5 14h5M9.5 17h3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4 shrink-0 text-[var(--fg-subtle)]" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
      <path d="M12 4v10m0 0 4-4m-4 4-4-4M5 19.25h14" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function WaveformIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
      <path d="M5 10v4M8 7v10M11 5v14M14 8v8M17 6v12M20 10v4" strokeLinecap="round" />
    </svg>
  );
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} بایت`;
  if (bytes < 1024 * 1024) return `${toFaDigits(Math.max(1, Math.round(bytes / 1024)))} کیلوبایت`;
  return `${toFaDigits((bytes / (1024 * 1024)).toFixed(1))} مگابایت`;
}

function Avatar({ author }: { author: TicketMessage["author"] }) {
  const staff = author === "STAFF";
  return (
    <span
      className={cn(
        "mb-1 grid size-8 shrink-0 place-items-center rounded-xl border shadow-[var(--shadow-xs)] sm:size-11 sm:rounded-2xl",
        staff ? "border-[var(--border-brand)] bg-[var(--brand-soft)] text-[var(--brand)]" : "border-[var(--border-subtle)] bg-[var(--bg-elev-2)] text-[var(--fg-muted)]",
      )}
      role="img"
      aria-label={staff ? "پشتیبانی" : "مشتری"}
    >
      {staff ? (
          <svg viewBox="0 0 24 24" className="size-4 sm:size-6" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
          <path d="M5 13v-2a7 7 0 0 1 14 0v2" strokeLinecap="round" />
          <path d="M5 13H3.5v3A1.5 1.5 0 0 0 5 17.5h1V13M19 13h1.5v3a1.5 1.5 0 0 1-1.5 1.5h-1V13" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M17 18c-.8 1.2-2.1 1.8-4 1.8h-1" strokeLinecap="round" />
        </svg>
      ) : (
          <svg viewBox="0 0 24 24" className="size-4 sm:size-6" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
          <circle cx="12" cy="8" r="3.5" />
          <path d="M4.5 20c.7-3.4 3.2-5.3 7.5-5.3s6.8 1.9 7.5 5.3" strokeLinecap="round" />
        </svg>
      )}
    </span>
  );
}
