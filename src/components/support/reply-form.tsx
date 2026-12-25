"use client";

import * as React from "react";
import { useActionState } from "react";
import Image from "next/image";

import { EmojiPicker } from "@/components/support/emoji-picker";
import { SendButton } from "@/components/ui/beui-send-button";
import { Button } from "@/components/ui/button";
import { cn, toFaDigits } from "@/lib/utils";
import { replyAsCustomer, replyAsStaff, type TicketFormState } from "@/modules/support/actions";
import { TICKET_BODY_MAX } from "@/modules/support/copy";
import type { ReplyTemplate } from "@/modules/support/templates";
import type { TicketReplyTarget } from "@/modules/support/queries";

type UploadedAttachment = {
  id: string;
  filename: string;
  preview: string;
  sizeBytes: number;
  mimeType: string;
};

type Drafted = TicketFormState & { draft: string; version: number };
const idle: Drafted = { status: "idle", draft: "", version: 0 };

type ReplyContext = {
  replyTo?: TicketReplyTarget | null;
  onCancelReply?: () => void;
  onMessageSent?: () => void;
  onTypingChange?: (isTyping: boolean) => void;
};

type ReplyFormProps =
  | ({ side: "customer"; number: string; closed: boolean } & ReplyContext)
  | ({ side: "staff"; ticketId: string; customerName: string; templates: ReplyTemplate[]; readOnly?: boolean } & ReplyContext);

const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp";
const FILE_ACCEPT = [
  IMAGE_ACCEPT,
  "application/pdf",
  "text/plain",
  "text/csv",
  "application/json",
  "application/zip",
  "application/msword",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "audio/*",
].join(",");

/** جعبهٔ پاسخ با قالب‌بندی امن، فایل، تصویر، اموجی و پیام صوتی. */
export function ReplyForm(props: ReplyFormProps) {
  const [length, setLength] = React.useState(0);
  const [attachments, setAttachments] = React.useState<UploadedAttachment[]>([]);
  const [uploading, setUploading] = React.useState(false);
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const [attachmentMenuOpen, setAttachmentMenuOpen] = React.useState(false);
  const [formattingOpen, setFormattingOpen] = React.useState(false);
  const [recording, setRecording] = React.useState(false);
  const [recordingSeconds, setRecordingSeconds] = React.useState(0);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const attachmentMenuRef = React.useRef<HTMLDivElement>(null);
  const typingTimerRef = React.useRef<number | null>(null);
  const recorderRef = React.useRef<MediaRecorder | null>(null);
  const recordingStreamRef = React.useRef<MediaStream | null>(null);
  const recordingChunksRef = React.useRef<Blob[]>([]);
  const recordingCancelledRef = React.useRef(false);
  const onTypingChange = props.onTypingChange;

  const notifyTyping = React.useCallback((isTyping: boolean) => {
    if (typingTimerRef.current !== null) window.clearTimeout(typingTimerRef.current);
    onTypingChange?.(isTyping);
    if (isTyping) {
      typingTimerRef.current = window.setTimeout(() => {
        typingTimerRef.current = null;
        onTypingChange?.(false);
      }, 1_500);
    }
  }, [onTypingChange]);

  React.useEffect(() => () => {
    if (typingTimerRef.current !== null) window.clearTimeout(typingTimerRef.current);
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recordingCancelledRef.current = true;
      recorderRef.current.stop();
    }
    recordingStreamRef.current?.getTracks().forEach((track) => track.stop());
    onTypingChange?.(false);
  }, [onTypingChange]);

  React.useEffect(() => {
    if (!attachmentMenuOpen) return;
    const close = (event: MouseEvent) => {
      if (!attachmentMenuRef.current?.contains(event.target as Node)) setAttachmentMenuOpen(false);
    };
    const escape = (event: KeyboardEvent) => event.key === "Escape" && setAttachmentMenuOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", escape);
    };
  }, [attachmentMenuOpen]);

  React.useEffect(() => {
    if (!recording) return;
    const startedAt = Date.now();
    const timer = window.setInterval(() => setRecordingSeconds(Math.floor((Date.now() - startedAt) / 1000)), 250);
    return () => window.clearInterval(timer);
  }, [recording]);

  const [state, action, pending] = useActionState(
    async (prev: Drafted, formData: FormData): Promise<Drafted> => {
      const send = props.side === "customer" ? replyAsCustomer : replyAsStaff;
      const result = await send(prev, formData);
      const draft = result.status === "success" ? "" : String(formData.get("body") ?? "");
      setLength(draft.length);
      if (result.status === "success") {
        for (const attachment of attachments) URL.revokeObjectURL(attachment.preview);
        setAttachments([]);
        setUploadError(null);
        notifyTyping(false);
        props.onCancelReply?.();
        props.onMessageSent?.();
      }
      return { ...result, draft, version: prev.version + 1 };
    },
    idle,
  );

  const actionDisabled = pending || uploading || (props.side === "staff" && props.readOnly);
  const disabled = actionDisabled || recording;
  const error = state.errors?.body ?? (state.status === "error" ? state.message : undefined);

  const resize = React.useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "0px";
    const compact = window.matchMedia("(max-width: 639px)").matches;
    const [minHeight, maxHeight] = compact ? [52, 176] : [64, 240];
    textarea.style.height = `${Math.min(Math.max(textarea.scrollHeight, minHeight), maxHeight)}px`;
  }, []);

  React.useEffect(() => resize(), [resize, state.version]);

  const setBodyValue = (value: string, selectionStart?: number, selectionEnd?: number) => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const next = value.slice(0, TICKET_BODY_MAX);
    textarea.value = next;
    const start = Math.min(selectionStart ?? next.length, next.length);
    const end = Math.min(selectionEnd ?? start, next.length);
    textarea.focus();
    textarea.setSelectionRange(start, end);
    setLength(next.length);
    resize();
    notifyTyping(next.length > 0);
  };

  const insertText = (text: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const current = textarea.value;
    const separator = current && !current.endsWith("\n") ? "\n\n" : "";
    setBodyValue(`${current}${separator}${text}`);
  };

  const insertEmoji = (emoji: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart ?? textarea.value.length;
    const end = textarea.selectionEnd ?? textarea.value.length;
    const next = `${textarea.value.slice(0, start)}${emoji}${textarea.value.slice(end)}`;
    setBodyValue(next, start + emoji.length, start + emoji.length);
  };

  const toggleFormat = (prefix: string, suffix = prefix) => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const value = textarea.value;
    const start = textarea.selectionStart ?? value.length;
    const end = textarea.selectionEnd ?? value.length;
    const selected = value.slice(start, end);
    const before = value.slice(0, start);
    const after = value.slice(end);

    // A selected formatted span is unwrapped as a whole.
    if (
      selected.length > prefix.length + suffix.length &&
      selected.startsWith(prefix) &&
      (suffix.length === 0 || selected.endsWith(suffix))
    ) {
      const inner = selected.slice(prefix.length, suffix.length ? -suffix.length : undefined);
      setBodyValue(`${before}${inner}${after}`, start, start + inner.length);
      return;
    }

    // This is the important toggle case: the first click selects the inserted
    // placeholder, so the second click sees its surrounding markers and removes
    // them instead of nesting another copy of the format.
    const leftMarker = value.slice(Math.max(0, start - prefix.length), start);
    const rightMarker = value.slice(end, end + suffix.length);
    if (selected && leftMarker === prefix && (suffix.length === 0 || rightMarker === suffix)) {
      const nextStart = start - prefix.length;
      setBodyValue(`${value.slice(0, nextStart)}${selected}${value.slice(end + suffix.length)}`, nextStart, nextStart + selected.length);
      return;
    }

    // If the caret was moved inside an already formatted span, toggling still
    // unwraps that span. Bullet formatting is line based, so it only needs the
    // line prefix check below.
    if (!selected && suffix.length > 0) {
      const markerStart = before.lastIndexOf(prefix);
      if (markerStart >= 0 && value.slice(end, end + suffix.length) === suffix) {
        const inner = value.slice(markerStart + prefix.length, end);
        if (!inner.includes("\n")) {
          setBodyValue(`${value.slice(0, markerStart)}${inner}${value.slice(end + suffix.length)}`, markerStart, markerStart + inner.length);
          return;
        }
      }
    }

    if (!selected && suffix.length === 0) {
      const lineStart = value.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
      if (value.slice(lineStart, lineStart + prefix.length) === prefix) {
        setBodyValue(`${value.slice(0, lineStart)}${value.slice(lineStart + prefix.length)}`, start - prefix.length, start - prefix.length);
        return;
      }
    }

    const content = selected || "متن";
    const next = `${before}${prefix}${content}${suffix}${after}`;
    const nextStart = start + prefix.length;
    setBodyValue(next, nextStart, nextStart + content.length);
  };

  const uploadFiles = async (input: FileList | File[] | null) => {
    if (!input || input.length === 0) return;
    const files = Array.from(input);
    if (attachments.length + files.length > 6) {
      setUploadError("هم‌زمان حداکثر ۶ پیوست می‌توانید بفرستید.");
      return;
    }
    setUploadError(null);
    setUploading(true);
    try {
      for (const file of files) {
        const formData = new FormData();
        formData.append("file", file);
        const headers: Record<string, string> = { "x-ticket-side": props.side };
        if (props.side === "customer" && props.number) headers["x-ticket-number"] = props.number;
        if (props.side === "staff") headers["x-ticket-id"] = props.ticketId;
        const response = await fetch("/api/tickets/uploads", { method: "POST", body: formData, headers });
        const result = (await response.json().catch(() => null)) as { id?: string; filename?: string; sizeBytes?: number; mimeType?: string; error?: string } | null;
        if (!response.ok || !result?.id) throw new Error(result?.error ?? "آپلود پیوست ناموفق بود.");
        setAttachments((current) => [...current, {
          id: result.id!,
          filename: result.filename ?? file.name,
          preview: URL.createObjectURL(file),
          sizeBytes: result.sizeBytes ?? file.size,
          mimeType: result.mimeType ?? file.type,
        }]);
      }
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "آپلود پیوست ناموفق بود.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const openFilePicker = (accept: string) => {
    if (!fileInputRef.current) return;
    fileInputRef.current.accept = accept;
    fileInputRef.current.click();
    setAttachmentMenuOpen(false);
  };

  const startVoiceRecording = async () => {
    setAttachmentMenuOpen(false);
    setUploadError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setUploadError("ضبط صدا در این مرورگر در دسترس نیست.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"]
        .find((candidate) => MediaRecorder.isTypeSupported(candidate));
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      recordingStreamRef.current = stream;
      recordingChunksRef.current = [];
      recordingCancelledRef.current = false;
      recorderRef.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) recordingChunksRef.current.push(event.data);
      };
      recorder.onerror = () => {
        setUploadError("ضبط صدا ناموفق بود؛ دوباره امتحان کنید.");
        setRecording(false);
      };
      recorder.onstop = () => {
        const cancelled = recordingCancelledRef.current;
        const chunks = recordingChunksRef.current;
        const type = recorder.mimeType || "audio/webm";
        recordingStreamRef.current?.getTracks().forEach((track) => track.stop());
        recordingStreamRef.current = null;
        recorderRef.current = null;
        recordingChunksRef.current = [];
        setRecording(false);
        if (cancelled || chunks.length === 0) return;
        const extension = type.includes("ogg") ? "ogg" : type.includes("mp4") ? "m4a" : "webm";
        const blob = new Blob(chunks, { type });
        void uploadFiles([new File([blob], `voice-${Date.now()}.${extension}`, { type })]);
      };
      recorder.start(250);
      setRecordingSeconds(0);
      setRecording(true);
    } catch {
      recordingStreamRef.current?.getTracks().forEach((track) => track.stop());
      recordingStreamRef.current = null;
      setUploadError("اجازهٔ دسترسی به میکروفون داده نشد یا ضبط صدا ممکن نیست.");
    }
  };

  const stopVoiceRecording = (cancel = false) => {
    const recorder = recorderRef.current;
    if (!recorder) return;
    recordingCancelledRef.current = cancel;
    if (recorder.state !== "inactive") recorder.stop();
  };

  const removeAttachment = (id: string) => {
    const headers: Record<string, string> = { "x-ticket-side": props.side };
    if (props.side === "customer" && props.number) headers["x-ticket-number"] = props.number;
    if (props.side === "staff") headers["x-ticket-id"] = props.ticketId;
    void fetch(`/api/tickets/uploads?id=${encodeURIComponent(id)}`, { method: "DELETE", headers });
    setAttachments((current) => {
      const item = current.find((attachment) => attachment.id === id);
      if (item) URL.revokeObjectURL(item.preview);
      return current.filter((attachment) => attachment.id !== id);
    });
  };

  const hasContent = length > 0 || attachments.length > 0;
  const showSend = hasContent || pending;
  const nearLimit = length > TICKET_BODY_MAX * 0.9;
  const toolButton =
    "grid size-10 place-items-center rounded-xl border border-[var(--border-subtle)] bg-[color-mix(in_oklab,var(--bg-inset)_75%,transparent)] text-[var(--fg-secondary)] transition-[background-color,border-color,color,transform,box-shadow] hover:border-[var(--border-brand)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 aria-expanded:border-[var(--border-brand)] aria-expanded:bg-[var(--brand-soft)] aria-expanded:text-[var(--brand)] aria-pressed:border-[var(--border-brand)] aria-pressed:bg-[var(--brand-soft)] aria-pressed:text-[var(--brand)] sm:size-11";

  return (
    <form
      action={action}
      noValidate
      onSubmit={(event) => {
        if (recording) {
          event.preventDefault();
          setUploadError("اول ضبط صدا را متوقف کنید، بعد پیام را بفرستید.");
          return;
        }
        if (uploading) {
          event.preventDefault();
          setUploadError("لطفاً صبر کنید تا پیوست کامل آپلود شود.");
          return;
        }
        notifyTyping(false);
      }}
    >
      {props.side === "customer" ? <input type="hidden" name="number" value={props.number} /> : <input type="hidden" name="ticketId" value={props.ticketId} />}
      <input type="hidden" name="replyToMessageId" value={props.replyTo?.id ?? ""} />
      {attachments.map((attachment) => <input key={attachment.id} type="hidden" name="attachmentId" value={attachment.id} />)}

      <div className="liquid-glass-sm relative rounded-[1.75rem] border border-[var(--border-subtle)] shadow-[var(--shadow-md)] transition-[border-color,box-shadow] duration-300 focus-within:border-[var(--border-brand)] focus-within:shadow-[0_0_0_3px_var(--brand-ring),0_18px_46px_-20px_color-mix(in_oklab,var(--brand)_55%,transparent)]">
        <span aria-hidden className="pointer-events-none absolute inset-x-10 top-0 h-px bg-[linear-gradient(90deg,transparent,color-mix(in_oklab,var(--brand)_70%,transparent),transparent)] opacity-80" />

        {props.replyTo && (
          <div className="mx-2.5 mt-2.5 flex items-center gap-2 rounded-2xl bg-[color-mix(in_oklab,var(--brand-soft)_60%,transparent)] py-2 ps-3 pe-1.5">
            <div className="min-w-0 flex-1 border-s-2 border-[var(--brand)] ps-2.5">
              <p className="text-micro font-medium text-[var(--brand-text)]">در پاسخ به {props.replyTo.author === "STAFF" ? props.replyTo.staffName || "پشتیبانی" : props.side === "customer" ? "شما" : "مشتری"}</p>
              <p className="mt-0.5 truncate text-micro leading-5 text-[var(--fg-muted)]">{props.replyTo.body || "پیوست"}</p>
            </div>
            <button
              type="button"
              onClick={() => props.onCancelReply?.()}
              aria-label="لغو پاسخ"
              className="grid size-9 shrink-0 place-items-center rounded-full text-lg leading-none text-[var(--fg-muted)] transition-colors hover:bg-[var(--bg-elev-3)] hover:text-[var(--brand)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)]"
            >
              ×
            </button>
          </div>
        )}

        {attachments.length > 0 && (
          <div data-lenis-prevent className="flex gap-2.5 overflow-x-auto px-3.5 pb-1 pt-4 [scrollbar-width:none]" aria-label="پیوست‌های پیام">
            {attachments.map((attachment) => (
              <div key={attachment.id} className="relative shrink-0">
                {attachment.mimeType.startsWith("image/") ? (
                  <Image src={attachment.preview} alt={attachment.filename} width={56} height={56} unoptimized className="size-14 rounded-xl border border-[var(--border-subtle)] object-cover" />
                ) : attachment.mimeType.startsWith("audio/") ? (
                  <div className="flex h-14 w-56 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--brand-soft)] text-[var(--brand)]" aria-hidden><VoiceIcon /></span>
                    <audio controls src={attachment.preview} className="h-8 min-w-0 flex-1" aria-label={attachment.filename} />
                  </div>
                ) : (
                  <div className="flex h-14 w-48 items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-[var(--border-subtle)] text-[var(--brand)]" aria-hidden><FileIcon /></span>
                    <span className="min-w-0 flex-1 text-start">
                      <span className="block truncate text-micro font-medium text-[var(--fg-secondary)]">{attachment.filename}</span>
                      <span className="block text-micro text-[var(--fg-subtle)]">{formatFileSize(attachment.sizeBytes)}</span>
                    </span>
                  </div>
                )}
                <button
                  type="button"
                  aria-label={`حذف ${attachment.filename}`}
                  onClick={() => removeAttachment(attachment.id)}
                  className="absolute -end-1.5 -top-1.5 grid size-7 place-items-center rounded-full border border-[var(--border-default)] bg-[var(--bg-elev-3)] text-base leading-none text-[var(--fg-secondary)] shadow-[var(--shadow-sm)] transition-colors hover:bg-[var(--danger-soft)] hover:text-[var(--danger-text)] sm:size-6 sm:text-sm"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        <label htmlFor={`reply-body-${props.side}`} className="sr-only">متن جواب</label>
        <textarea
          key={state.version}
          ref={textareaRef}
          defaultValue={state.draft}
          dir="rtl"
          data-lenis-prevent
          id={`reply-body-${props.side}`}
          name="body"
          rows={1}
          maxLength={TICKET_BODY_MAX}
          className="block max-h-44 min-h-[3.25rem] w-full resize-none overflow-y-auto bg-transparent px-4 pb-2 pt-3.5 text-base leading-7 text-[var(--fg-primary)] outline-none placeholder:text-[var(--fg-subtle)] disabled:cursor-not-allowed disabled:opacity-60 sm:max-h-60 sm:min-h-16 sm:px-5 sm:pt-4"
          placeholder={props.side === "staff" ? "جواب روشن و کامل برای مشتری بنویسید…" : props.closed ? "اگر هنوز مشکل دارید بنویسید؛ تیکت دوباره باز می‌شود." : "پیامتان را بنویسید…"}
          onInput={(event) => {
            resize();
            notifyTyping(event.currentTarget.value.length > 0);
          }}
          onChange={(event) => setLength(event.currentTarget.value.length)}
          onKeyDown={(event) => {
            // روی گوشی Enter خط جدید می‌سازد و ارسال فقط با دکمه است؛ ارسال ناخواسته پیش نیاید.
            if (event.key !== "Enter" || event.nativeEvent.isComposing || event.shiftKey || window.matchMedia("(pointer: coarse)").matches) return;
            event.preventDefault();
            if (!disabled) {
              notifyTyping(false);
              event.currentTarget.form?.requestSubmit();
            }
          }}
          aria-invalid={Boolean(state.errors?.body)}
          disabled={props.side === "staff" && props.readOnly}
        />

        {formattingOpen && (
          <div className="mx-3 mb-1 flex flex-wrap items-center gap-1 border-t border-[var(--border-hairline)] pt-2" role="toolbar" aria-label="قالب‌بندی متن">
            <FormatButton label="پررنگ" onClick={() => toggleFormat("**")}><strong>B</strong></FormatButton>
            <FormatButton label="کج" onClick={() => toggleFormat("_")}><em>I</em></FormatButton>
            <FormatButton label="کد" onClick={() => toggleFormat("`")}><span className="font-mono text-xs">&lt;/&gt;</span></FormatButton>
            <FormatButton label="خط‌خورده" onClick={() => toggleFormat("~~")}><s>S</s></FormatButton>
            <FormatButton label="فهرست" onClick={() => toggleFormat("• ", "")}><span>•</span></FormatButton>
            <span className="ms-1 text-xs text-[var(--fg-subtle)]">استایل ساده و امن</span>
          </div>
        )}

        {recording && (
          <div className="mx-3 mb-2 flex items-center justify-between gap-3 rounded-2xl border border-[color-mix(in_oklab,var(--danger)_45%,var(--border-subtle))] bg-[color-mix(in_oklab,var(--danger)_8%,transparent)] px-3 py-2" role="status">
            <span className="flex items-center gap-2 text-micro font-medium text-[var(--danger-text)]"><span className="size-2 animate-pulse rounded-full bg-[var(--danger)]" aria-hidden />در حال ضبط ویس · {toFaDigits(formatRecordingTime(recordingSeconds))}</span>
            <span className="flex items-center gap-1.5">
              <button type="button" onClick={() => stopVoiceRecording(true)} className="rounded-lg px-2.5 py-1.5 text-micro text-[var(--fg-muted)] hover:bg-[var(--bg-elev-2)]">لغو</button>
              <button type="button" onClick={() => stopVoiceRecording()} className="rounded-lg bg-[var(--danger)] px-3 py-1.5 text-micro font-medium text-white hover:brightness-110">پایان ضبط</button>
            </span>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 px-2.5 pb-2.5 pt-0.5 sm:px-3 sm:pb-3" dir="ltr">
          <div className="flex items-center gap-1.5">
              <div ref={attachmentMenuRef} className="relative">
                <button
                  type="button"
                  disabled={disabled}
                  className={toolButton}
                  aria-label="افزودن تصویر یا فایل"
                  aria-expanded={attachmentMenuOpen}
                  onClick={() => setAttachmentMenuOpen((value) => !value)}
                >
                  <PlusIcon className={attachmentMenuOpen ? "rotate-45" : ""} />
                </button>
                {attachmentMenuOpen && !disabled && (
                  <div className="absolute bottom-[calc(100%+0.625rem)] left-0 z-30 w-[min(16rem,calc(100vw-3rem))] rounded-2xl border border-[var(--border-default)] bg-[color-mix(in_oklab,var(--bg-elev-3)_96%,transparent)] p-2.5 text-start shadow-[var(--shadow-lg)] backdrop-blur-xl" dir="rtl" role="menu" aria-label="افزودن به پیام">
                    <p className="px-2 pb-1.5 text-micro font-medium text-[var(--fg-muted)]">افزودن به پیام</p>
                    <AttachmentMenuButton icon={<ImageIcon />} label="تصویر" hint="JPG · PNG · WEBP" onClick={() => openFilePicker(IMAGE_ACCEPT)} />
                    <AttachmentMenuButton icon={<FileIcon />} label="فایل" hint="PDF · Word · Excel · ZIP" onClick={() => openFilePicker(FILE_ACCEPT)} />
                  </div>
                )}
              </div>
            <EmojiPicker onSelect={insertEmoji} disabled={disabled} size="lg" />
            <button type="button" disabled={disabled} onClick={() => setFormattingOpen((value) => !value)} aria-label="قالب‌بندی متن" aria-pressed={formattingOpen} className={`${toolButton} text-sm font-semibold`}>Aa</button>
          </div>

          <div className="flex items-center gap-2.5">
            {length > 0 && (
              <span className={cn("num whitespace-nowrap text-micro tabular-nums transition-colors", nearLimit ? "font-medium text-[var(--danger-text)]" : "text-[var(--fg-subtle)]")} aria-live="polite">
                {toFaDigits(length)} / {toFaDigits(TICKET_BODY_MAX)}
              </span>
            )}
            <div key={showSend ? "send" : "mic"} className="anim-pop">
              {showSend ? (
                <SendButton dir="rtl" loading={pending} disabled={disabled} />
              ) : (
              <button
                type="button"
                disabled={actionDisabled}
                aria-label={recording ? "پایان ضبط پیام صوتی" : "ضبط پیام صوتی"}
                aria-pressed={recording}
                title={recording ? "پایان ضبط" : "ضبط پیام صوتی"}
                onClick={() => (recording ? stopVoiceRecording() : void startVoiceRecording())}
                className={`grid size-11 place-items-center rounded-2xl border sm:size-12 transition-[background-color,border-color,color,box-shadow,transform] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 ${recording ? "border-[var(--danger)] bg-[var(--danger-soft)] text-[var(--danger-text)] shadow-[0_0_0_4px_var(--danger-soft)]" : "border-[var(--border-default)] bg-[color-mix(in_oklab,var(--bg-elev-2)_82%,transparent)] text-[var(--fg-secondary)] hover:border-[var(--border-brand)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand)] hover:shadow-[var(--shadow-sm)]"}`}
              >
                <VoiceIcon className="size-5" />
                <span className="sr-only">{recording ? "پایان ضبط" : "ضبط پیام صوتی"}</span>
              </button>
              )}
            </div>
          </div>
        </div>

        <input ref={fileInputRef} type="file" accept={FILE_ACCEPT} multiple className="sr-only" onChange={(event) => void uploadFiles(event.target.files)} disabled={disabled} />
      </div>

      {props.side === "staff" && props.templates.length > 0 && (
        <div className="mt-3 rounded-xl border border-[var(--border-hairline)] bg-[color-mix(in_oklab,var(--bg-inset)_45%,transparent)] p-2.5" aria-label="پاسخ‌های پرتکرار">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-micro font-medium text-[var(--fg-muted)]">پاسخ‌های پرتکرار</span>
            <span className="hidden text-micro text-[var(--fg-subtle)] sm:inline">با یک کلیک درج می‌شود</span>
          </div>
          <div data-lenis-prevent className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible">
            {props.templates.slice(0, 6).map((template) => (
              <button
                key={template.id}
                type="button"
                disabled={disabled}
                className="inline-flex min-h-9 max-w-full shrink-0 items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] px-3 text-micro font-medium text-[var(--fg-secondary)] transition-[background-color,border-color,color] hover:border-[var(--border-brand)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand)] disabled:cursor-not-allowed disabled:opacity-40"
                onClick={() => insertText(template.body.replace(/\{\{\s*customerName\s*\}\}/gi, props.customerName || "دوست عزیز"))}
              >
                <span className="max-w-48 truncate">{template.title}</span>
              </button>
            ))}
            {props.templates.length > 6 && (
              <select
                defaultValue=""
                disabled={disabled}
                aria-label="قالب‌های بیشتر"
                className="h-8 max-w-48 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] px-3 text-micro text-[var(--fg-secondary)] focus:border-[var(--brand)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)]"
                onChange={(event) => {
                  const template = props.templates.find((item) => item.id === event.target.value);
                  if (template) insertText(template.body.replace(/\{\{\s*customerName\s*\}\}/gi, props.customerName || "دوست عزیز"));
                  event.currentTarget.value = "";
                }}
              >
                <option value="">قالب‌های بیشتر…</option>
                {props.templates.slice(6).map((template) => <option key={template.id} value={template.id}>{template.title}</option>)}
              </select>
            )}
          </div>
        </div>
      )}

      {(uploadError || error) && <p className="mt-2 text-meta text-[var(--danger-text)]" role="alert">{uploadError ?? error}</p>}
      {state.status === "success" && state.message && <p className="mt-2 text-meta text-[var(--ok-text)]" role="status">{state.message}</p>}

      <div className={`mt-2 items-center justify-between gap-3 px-1 ${props.side === "staff" ? "flex" : "hidden sm:flex"}`}>
        <span className="hidden text-xs text-[var(--fg-muted)] sm:inline">ارسال سریع: <bdi dir="ltr">Enter</bdi> · خط جدید: <bdi dir="ltr">Shift+Enter</bdi></span>
        {props.side === "staff" && <Button type="submit" name="close" value="1" variant="outline" disabled={disabled}>ارسال و بستن</Button>}
      </div>
    </form>
  );
}


function FormatButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" aria-label={label} title={label} onClick={onClick} className="grid size-10 place-items-center rounded-xl text-base text-[var(--fg-secondary)] transition-[background-color,color,box-shadow] hover:bg-[var(--brand-soft)] hover:text-[var(--brand)] hover:shadow-[var(--shadow-xs)]">{children}</button>;
}

function AttachmentMenuButton({ icon, label, hint, onClick }: { icon: React.ReactNode; label: string; hint: string; onClick: () => void }) {
  return (
    <button type="button" role="menuitem" onClick={onClick} className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-start transition-[background-color,color] hover:bg-[var(--brand-soft)]">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--brand-soft)] text-[var(--brand)]">{icon}</span>
      <span className="min-w-0"><span className="block text-micro font-medium text-[var(--fg-primary)]">{label}</span><span className="block truncate text-micro text-[var(--fg-subtle)]">{hint}</span></span>
    </button>
  );
}

function PlusIcon({ className = "" }: { className?: string }) {
  return <svg viewBox="0 0 24 24" className={`size-5 transition-transform ${className}`} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><path d="M12 5v14M5 12h14" strokeLinecap="round" /></svg>;
}

function ImageIcon() {
  return <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden><rect x="3.5" y="4.5" width="17" height="15" rx="2.5" /><circle cx="8.5" cy="9" r="1.5" /><path d="m4.5 17 4.5-4 3.2 2.7 2.2-2 5.1 4.3" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function FileIcon() {
  return <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden><path d="M7 3.75h7l3 3V20.25H7z" strokeLinejoin="round" /><path d="M14 3.75v3h3M9.5 11h5M9.5 14h5M9.5 17h3" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function VoiceIcon({ className = "size-4" }: { className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden><rect x="8" y="3.5" width="8" height="12" rx="4" /><path d="M5 11.5a7 7 0 0 0 14 0M12 18.5v3M9 21.5h6" strokeLinecap="round" /></svg>;
}

function formatRecordingTime(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${toFaDigits(bytes)} بایت`;
  if (bytes < 1024 * 1024) return `${toFaDigits(Math.max(1, Math.round(bytes / 1024)))} کیلوبایت`;
  return `${toFaDigits((bytes / (1024 * 1024)).toFixed(1))} مگابایت`;
}
