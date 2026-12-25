"use client";

import * as React from "react";

import { ReplyForm } from "@/components/support/reply-form";
import { TicketSatisfaction } from "@/components/support/ticket-satisfaction";
import { TicketThread } from "@/components/support/ticket-thread";
import { AmbientBackdrop } from "@/components/ui/ambient-backdrop";
import { closeTicketAsCustomer } from "@/modules/support/actions";
import type { TicketMessage, TicketPresence, TicketReplyTarget } from "@/modules/support/queries";
import type { ReplyTemplate } from "@/modules/support/templates";

type TicketChatProps =
  | {
      viewer: "customer";
      messages: TicketMessage[];
      number: string;
      closed: boolean;
      satisfactionRating: number | null;
      presence: TicketPresence;
    }
  | {
      viewer: "staff";
      messages: TicketMessage[];
      ticketId: string;
      customerName: string;
      templates: ReplyTemplate[];
      readOnly?: boolean;
      presence: TicketPresence;
    };

type LiveStatus = "OPEN" | "ANSWERED" | "CLOSED";
type LiveMessage = Omit<TicketMessage, "createdAt"> & { createdAt: string };
type LiveMessagesPayload = {
  ticket: {
    status: LiveStatus;
    satisfactionRating: number | null;
  };
  messages: LiveMessage[];
  presence?: TicketPresence;
};

const PRESENCE_INTERVAL_MS = 3_000;
const PRESENCE_FALLBACK_POLL_MS = 1_500;

function normalizeMessages(messages: LiveMessage[]): TicketMessage[] {
  return messages.map((message) => ({ ...message, createdAt: new Date(message.createdAt) }));
}

function messageListChanged(current: TicketMessage[], next: TicketMessage[]): boolean {
  return (
    current.length !== next.length ||
    current.some((message, index) => {
      const nextMessage = next[index];
      return !nextMessage || message.id !== nextMessage.id || message.createdAt.getTime() !== nextMessage.createdAt.getTime();
    })
  );
}

/** کنترلر مشترک چت مشتری و پنل ادمین با stream زندهٔ پیام و حضور. */
export function TicketChat(props: TicketChatProps) {
  const customer = props.viewer === "customer";
  const ticketKey = customer ? props.number : props.ticketId;
  const [replyTo, setReplyTo] = React.useState<TicketReplyTarget | null>(null);
  const [messages, setMessages] = React.useState(props.messages);
  const [liveStatus, setLiveStatus] = React.useState<LiveStatus>(
    customer && props.closed ? "CLOSED" : "OPEN",
  );
  const [satisfactionRating, setSatisfactionRating] = React.useState<number | null>(
    customer ? props.satisfactionRating : null,
  );
  const [presence, setPresence] = React.useState<TicketPresence>(props.presence);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const messagesRef = React.useRef(messages);
  const localTypingRef = React.useRef(false);

  const clearReply = React.useCallback(() => setReplyTo(null), []);
  const selectReply = React.useCallback((message: TicketReplyTarget) => {
    setReplyTo({
      id: message.id,
      author: message.author,
      staffName: message.staffName,
      body: message.body,
    });
  }, []);

  const closed = customer && liveStatus === "CLOSED";
  const presenceEndpoint = `/api/tickets/${encodeURIComponent(ticketKey)}/presence?side=${customer ? "customer" : "staff"}`;

  React.useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const scrollToLatest = React.useCallback((behavior: ScrollBehavior = "auto") => {
    const node = scrollRef.current;
    if (!node) return;
    node.scrollTo({ top: node.scrollHeight, behavior });
  }, []);

  React.useEffect(() => {
    const frame = window.requestAnimationFrame(() => scrollToLatest());
    return () => window.cancelAnimationFrame(frame);
  }, [scrollToLatest, ticketKey]);

  const applyMessages = React.useCallback((payload: LiveMessagesPayload) => {
    const nextMessages = normalizeMessages(payload.messages);
    const currentMessages = messagesRef.current;
    const changed = messageListChanged(currentMessages, nextMessages);
    const node = scrollRef.current;
    const wasNearBottom = !node || node.scrollHeight - node.scrollTop - node.clientHeight < 120;

    if (changed) {
      messagesRef.current = nextMessages;
      setMessages(nextMessages);
      if (wasNearBottom || currentMessages.length === 0) {
        window.requestAnimationFrame(() => scrollToLatest("smooth"));
      }
    }
    setLiveStatus(payload.ticket.status);
    setSatisfactionRating(payload.ticket.satisfactionRating);
    if (payload.presence) setPresence(payload.presence);
  }, [scrollToLatest]);

  const syncMessages = React.useCallback(async () => {
    try {
      const response = await fetch(
        `/api/tickets/${encodeURIComponent(ticketKey)}/messages?side=${props.viewer}`,
        {
          cache: "no-store",
          credentials: "same-origin",
          headers: { Accept: "application/json" },
        },
      );
      if (!response.ok) return;
      applyMessages((await response.json()) as LiveMessagesPayload);
    } catch {
      // stream بعدی وضعیت را دوباره می‌فرستد.
    }
  }, [applyMessages, props.viewer, ticketKey]);

  React.useEffect(() => {
    const source = new EventSource(
      `/api/tickets/${encodeURIComponent(ticketKey)}/stream?side=${props.viewer}`,
    );
    let fallbackTimer: number | null = null;

    const onMessages = (event: Event) => {
      try {
        applyMessages(JSON.parse((event as MessageEvent<string>).data) as LiveMessagesPayload);
      } catch {
        // پیام ناقص stream نباید اتصال زنده را از بین ببرد.
      }
    };
    const onPresence = (event: Event) => {
      try {
        setPresence(JSON.parse((event as MessageEvent<string>).data) as TicketPresence);
      } catch {
        // وضعیت بعدی دوباره از stream می‌رسد.
      }
    };

    source.addEventListener("messages", onMessages);
    source.addEventListener("presence", onPresence);
    source.onerror = () => {
      // EventSource خودش reconnect می‌کند؛ این fetch فقط حالت اولیهٔ قطعی را حفظ می‌کند.
      if (fallbackTimer === null) {
        fallbackTimer = window.setTimeout(() => {
          fallbackTimer = null;
          void syncMessages();
        }, 800);
      }
    };

    return () => {
      source.removeEventListener("messages", onMessages);
      source.removeEventListener("presence", onPresence);
      source.close();
      if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
    };
  }, [applyMessages, props.viewer, syncMessages, ticketKey]);

  const sendPresence = React.useCallback((typing = localTypingRef.current) => {
    void fetch(presenceEndpoint, {
      method: "POST",
      cache: "no-store",
      credentials: "same-origin",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ typing }),
    }).catch(() => {
      // heartbeat بعدی وضعیت را دوباره ثبت می‌کند.
    });
  }, [presenceEndpoint]);

  const syncPresence = React.useCallback(async () => {
    try {
      const response = await fetch(presenceEndpoint, {
        cache: "no-store",
        credentials: "same-origin",
        headers: { Accept: "application/json" },
      });
      if (!response.ok) return;
      setPresence((await response.json()) as TicketPresence);
    } catch {
      // اتصال زنده یا heartbeat بعدی وضعیت را دوباره می‌فرستد.
    }
  }, [presenceEndpoint]);

  /*
   * EventSource مسیر اصلی است؛ این poll سبک فقط برای محیط‌هایی است که proxy یا
   * serverless stream را بافر می‌کند. بدون آن، حضور مشتری ممکن است در پنل ادمین
   * تا اولین reload پنهان بماند، حتی در حالی که heartbeat به‌درستی ثبت شده است.
  */
  React.useEffect(() => {
    const initialPoll = window.setTimeout(() => void syncPresence(), 0);
    const timer = window.setInterval(() => void syncPresence(), PRESENCE_FALLBACK_POLL_MS);
    return () => {
      window.clearTimeout(initialPoll);
      window.clearInterval(timer);
    };
  }, [syncPresence]);

  const handleTypingChange = React.useCallback((typing: boolean) => {
    localTypingRef.current = typing;
    sendPresence(typing);
  }, [sendPresence]);

  React.useEffect(() => {
    const heartbeat = () => {
      if (document.visibilityState === "visible") sendPresence(localTypingRef.current);
    };
    const initialHeartbeat = window.setTimeout(heartbeat, 0);
    const timer = window.setInterval(heartbeat, PRESENCE_INTERVAL_MS);
    window.addEventListener("focus", heartbeat);
    document.addEventListener("visibilitychange", heartbeat);

    return () => {
      window.clearTimeout(initialHeartbeat);
      window.clearInterval(timer);
      window.removeEventListener("focus", heartbeat);
      document.removeEventListener("visibilitychange", heartbeat);
      localTypingRef.current = false;
      void fetch(presenceEndpoint, {
        method: "DELETE",
        cache: "no-store",
        credentials: "same-origin",
        keepalive: true,
      }).catch(() => {
        // اگر خروج بدون درخواست کامل شد، پنجرهٔ زمانی سرور رکورد را منقضی می‌کند.
      });
    };
  }, [presenceEndpoint, sendPresence]);

  const rootRef = React.useRef<HTMLDivElement>(null);
  const [showJump, setShowJump] = React.useState(false);

  const handleScroll = React.useCallback(() => {
    const node = scrollRef.current;
    if (!node) return;
    setShowJump(node.scrollHeight - node.scrollTop - node.clientHeight > 160);
  }, []);

  // روی گوشی، وقتی تیکت باز می‌شود کارت چت درست زیر هدر چسبان می‌نشیند؛ عنوان تیکت پشت هدر نمی‌رود.
  React.useEffect(() => {
    if (!customer || !window.matchMedia("(max-width: 639px)").matches) return;
    const timer = window.setTimeout(() => {
      const node = rootRef.current;
      const card = node?.closest("section") ?? node;
      if (!card) return;
      const box = card.getBoundingClientRect();
      const header = document.querySelector("header")?.offsetHeight ?? 0;
      if (box.bottom > window.innerHeight) window.scrollTo({ top: window.scrollY + box.top - header - 8 });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [customer, ticketKey]);

  const typingNames = customer
    ? presence.typingStaff.map((staff) => staff.name || "پشتیبانی")
    : presence.typingCustomers.map((item) => item.name || (props.viewer === "staff" ? props.customerName : "مشتری") || "مشتری");
  const typingLabel = typingNames.length
    ? `${typingNames.join("، ")} ${typingNames.length === 1 ? "در حال نوشتن است…" : "در حال نوشتن هستند…"}`
    : null;


  const onlineStaff = presence.onlineStaff;
  const onlineLabel =
    onlineStaff.length === 1
      ? `${onlineStaff[0].name} آنلاین است`
      : onlineStaff.length > 1
        ? `${onlineStaff.map((staff) => staff.name).join("، ")} آنلاین هستند`
        : null;

  return (
    <div ref={rootRef} className="flex flex-col">
      {customer ? (
        <div className="flex items-center gap-3 border-b border-[var(--border-hairline)] px-3.5 py-2.5 sm:px-6 sm:py-3.5">
          <span className="relative grid size-10 shrink-0 place-items-center rounded-2xl border border-[var(--border-brand)] bg-[var(--brand-soft)] text-[var(--brand)] shadow-[0_8px_20px_-10px_var(--brand)]">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
              <path d="M5 13v-2a7 7 0 0 1 14 0v2" strokeLinecap="round" />
              <path d="M5 13H3.5v3A1.5 1.5 0 0 0 5 17.5h1V13M19 13h1.5v3a1.5 1.5 0 0 1-1.5 1.5h-1V13" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M17 18c-.8 1.2-2.1 1.8-4 1.8h-1" strokeLinecap="round" />
            </svg>
            {onlineLabel && (
              <span className="absolute -bottom-0.5 -end-0.5 size-3 rounded-full border-2 border-[var(--bg-elev-1)] bg-[var(--ok)]" aria-hidden />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-sm font-bold">گفت‌وگو با پشتیبانی</p>
            <p
              className={`truncate text-micro ${onlineLabel ? "font-medium text-[var(--ok-text)]" : "text-[var(--fg-subtle)]"}`}
              role="status"
              aria-live="polite"
            >
              {onlineLabel ?? "پاسخ شما مستقیم به کارشناس پمپ‌خانه می‌رسد"}
            </p>
          </div>
          {!closed && (
            <form action={closeTicketAsCustomer} className="shrink-0">
              <input type="hidden" name="number" value={props.number} />
              <button
                type="submit"
                aria-label="مشکلم حل شد، بستن تیکت"
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3 text-micro font-medium text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-brand)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)]"
              >
                <svg viewBox="0 0 20 20" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden>
                  <path d="m4.5 10.5 3.5 3.5 7.5-8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>مشکلم حل شد</span>
              </button>
            </form>
          )}
        </div>
      ) : (
        presence.onlineCustomers.length > 0 && (
          <div className="flex justify-center px-3 pt-3">
            <PresencePill>
              {`${props.customerName || presence.onlineCustomers[0]?.name || "مشتری"} آنلاین است`}
            </PresencePill>
          </div>
        )
      )}

      <div
        className={
          customer
            ? "relative isolate overflow-hidden"
            : "relative bg-[radial-gradient(circle_at_1px_1px,color-mix(in_oklab,var(--brand)_16%,transparent)_1px,transparent_0)] [background-size:20px_20px]"
        }
      >
        {customer && (
          <>
            {/* همان شیدر مسی هیرو؛ روی آن یک لایهٔ گرافیتی تا متن‌ها همیشه خوانا بمانند */}
            <AmbientBackdrop contained intensity={0.9} />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,color-mix(in_oklab,var(--bg-base)_58%,transparent),color-mix(in_oklab,var(--bg-base)_36%,transparent)_45%,color-mix(in_oklab,var(--bg-base)_60%,transparent))]"
            />
          </>
        )}
        <div
          ref={scrollRef}
          data-lenis-prevent
          onScroll={handleScroll}
          className={
            customer
              ? "flex h-[clamp(14rem,calc(100dvh-var(--header-h,4rem)-24rem),36rem)] flex-col overflow-y-auto overscroll-contain px-3 py-3 [mask-image:linear-gradient(to_bottom,transparent,#000_14px,#000_calc(100%-14px),transparent)] sm:h-auto sm:max-h-[min(55dvh,34rem)] sm:min-h-[16rem] sm:px-6 sm:py-4 lg:h-[min(62dvh,38.5rem)] lg:max-h-none"
              : "flex max-h-[min(58dvh,36rem)] min-h-[12rem] flex-col overflow-y-auto overscroll-contain px-3 py-3 [mask-image:linear-gradient(to_bottom,transparent,#000_14px,#000_calc(100%-14px),transparent)] sm:px-5 sm:py-4"
          }
        >
          <div className="mt-auto">
            <TicketThread
              messages={messages}
              viewer={props.viewer}
              onReply={selectReply}
              replyToMessageId={replyTo?.id}
              immersive={customer}
            />
            {typingLabel && <TypingIndicator text={typingLabel} />}
          </div>
        </div>

        {showJump && (
          <button
            type="button"
            onClick={() => scrollToLatest("smooth")}
            aria-label="رفتن به آخرین پیام"
            className="anim-pop absolute bottom-3 end-3 z-10 grid size-10 place-items-center rounded-full border border-[var(--border-brand)] bg-[color-mix(in_oklab,var(--bg-elev-2)_92%,transparent)] text-[var(--brand)] shadow-[var(--shadow-md)] backdrop-blur transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)]"
          >
            <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden>
              <path d="m5 8 5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )}
      </div>

      <div
        className={
          customer
            ? "border-t border-[var(--border-hairline)] bg-[color-mix(in_oklab,var(--bg-elev-1)_72%,transparent)] p-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] sm:p-5"
            : "border-t border-[var(--border-hairline)] px-3 py-3 sm:px-5 sm:py-4"
        }
      >
        {customer && closed && <TicketSatisfaction number={props.number} rating={satisfactionRating} />}

        {customer ? (
          <ReplyForm
            side="customer"
            number={props.number}
            closed={closed}
            replyTo={replyTo}
            onCancelReply={clearReply}
            onMessageSent={syncMessages}
            onTypingChange={handleTypingChange}
          />
        ) : (
          <ReplyForm
            side="staff"
            ticketId={props.ticketId}
            customerName={props.customerName}
            templates={props.templates}
            readOnly={props.readOnly}
            replyTo={replyTo}
            onCancelReply={clearReply}
            onMessageSent={syncMessages}
            onTypingChange={handleTypingChange}
          />
        )}
      </div>
    </div>
  );
}


function PresencePill({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="mt-3 inline-flex items-center gap-2 rounded-full border border-[color-mix(in_oklab,var(--ok)_34%,var(--border-subtle))] bg-[color-mix(in_oklab,var(--ok-soft)_48%,transparent)] px-3 py-1.5 text-micro font-medium text-[var(--fg-secondary)]"
      role="status"
      aria-live="polite"
    >
      <span className="relative inline-flex size-2.5 shrink-0" aria-hidden>
        <span className="absolute inset-0 rounded-full bg-[var(--ok)] opacity-30 motion-safe:animate-ping" />
        <span className="relative size-2.5 rounded-full bg-[var(--ok)]" />
      </span>
      <span>{children}</span>
    </div>
  );
}

function TypingIndicator({ text }: { text: string }) {
  return (
    <div className="mt-3 flex justify-center" role="status" aria-live="polite">
      <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border-hairline)] bg-[color-mix(in_oklab,var(--bg-elev-2)_85%,transparent)] px-3 py-1.5 text-micro text-[var(--fg-muted)] shadow-[var(--shadow-xs)]">
        <span className="inline-flex items-center gap-1" aria-hidden>
          <span className="size-1.5 rounded-full bg-[var(--brand)] motion-safe:animate-bounce" style={{ animationDelay: "-0.24s" }} />
          <span className="size-1.5 rounded-full bg-[var(--brand)] motion-safe:animate-bounce" style={{ animationDelay: "-0.12s" }} />
          <span className="size-1.5 rounded-full bg-[var(--brand)] motion-safe:animate-bounce" />
        </span>
        <span>{text}</span>
      </span>
    </div>
  );
}
