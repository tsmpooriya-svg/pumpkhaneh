"use client";

/**
 * فرم تیکت تازه.
 * ساختار از 21st.dev «Support Ticket Form» (cnippet-dev): دکمه‌های دسته، متن با
 * شمارندهٔ حرف و دکمهٔ ارسال؛ رنگ و کنترل‌ها همان کنترل‌های خود سایت.
 */
import * as React from "react";
import { useActionState } from "react";
import Image from "next/image";

import { EmojiPicker } from "@/components/support/emoji-picker";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { cn, toFaDigits } from "@/lib/utils";
import { createTicket, type TicketFormState } from "@/modules/support/actions";
import { TICKET_BODY_MAX, TICKET_CATEGORIES, TICKET_CATEGORY_KEYS, TICKET_SUBJECT_MAX } from "@/modules/support/copy";

type Drafted = TicketFormState & { draft: { subject: string; orderNumber: string; body: string }; version: number };
const idle: Drafted = { status: "idle", draft: { subject: "", orderNumber: "", body: "" }, version: 0 };

export function NewTicketForm({
  orders,
  defaultOrder,
}: {
  orders: { number: string; label: string }[];
  defaultOrder?: string;
}) {
  const [category, setCategory] = React.useState<string>(defaultOrder ? "ORDER" : "");
  const [length, setLength] = React.useState(0);
  const [attachments, setAttachments] = React.useState<{ id: string; filename: string; preview: string; width: number; height: number }[]>([]);
  const [uploading, setUploading] = React.useState(false);
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const bodyRef = React.useRef<HTMLTextAreaElement>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  // React بعد از ارسال فرم را خالی می‌کند؛ با خطا، نوشته‌ها را برمی‌گردانیم
  const [state, action, pending] = useActionState(
    async (prev: Drafted, formData: FormData): Promise<Drafted> => {
      const result = await createTicket(prev, formData);
      const draft = {
        subject: String(formData.get("subject") ?? ""),
        orderNumber: String(formData.get("orderNumber") ?? ""),
        body: String(formData.get("body") ?? ""),
      };
      return { ...result, draft, version: prev.version + 1 };
    },
    idle,
  );
  const e = state.errors ?? {};
  const formRef = React.useRef<HTMLFormElement>(null);

  const insertEmoji = (emoji: string) => {
    const textarea = bodyRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart ?? textarea.value.length;
    const end = textarea.selectionEnd ?? textarea.value.length;
    const next = `${textarea.value.slice(0, start)}${emoji}${textarea.value.slice(end)}`.slice(0, TICKET_BODY_MAX);
    textarea.value = next;
    textarea.selectionStart = textarea.selectionEnd = Math.min(start + emoji.length, next.length);
    setLength(next.length);
    textarea.focus();
  };

  const uploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (attachments.length + files.length > 6) {
      setUploadError("هم‌زمان حداکثر ۶ تصویر می‌توانید بفرستید.");
      return;
    }
    setUploadError(null);
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        if (!file.type.startsWith("image/")) throw new Error("فقط فایل تصویری انتخاب کنید.");
        const formData = new FormData();
        formData.append("file", file);
        const response = await fetch("/api/tickets/uploads", { method: "POST", body: formData, headers: { "x-ticket-side": "customer" } });
        const result = (await response.json().catch(() => null)) as { id?: string; filename?: string; width?: number; height?: number; error?: string } | null;
        if (!response.ok || !result?.id) throw new Error(result?.error ?? "آپلود تصویر ناموفق بود.");
        setAttachments((current) => [...current, {
          id: result.id!,
          filename: result.filename ?? file.name,
          preview: URL.createObjectURL(file),
          width: result.width ?? 240,
          height: result.height ?? 180,
        }]);
      }
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "آپلود تصویر ناموفق بود.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  /*
    ثبت ناموفق: مکان‌نما به اولین بخش غلط می‌رود (دکمه‌های موضوع کلی، یا اولین
    خانهٔ قرمز). روی موبایل خطای «موضوع کلی» بالای صفحه است و بدون این، مشتری
    پس از زدن «ارسال تیکت» فقط می‌بیند هیچ اتفاقی نیفتاد.
  */
  React.useEffect(() => {
    if (!state.errors) return;
    const form = formRef.current;
    if (!form) return;
    const target = state.errors.category
      ? form.querySelector<HTMLElement>('input[name="category"]')
      : form.querySelector<HTMLElement>('[aria-invalid="true"]');
    target?.focus();
    if (state.errors.category) target?.closest("fieldset")?.scrollIntoView({ block: "center" });
  }, [state]);

  return (
    <form ref={formRef} key={state.version} action={action} className="space-y-5" noValidate onSubmit={(event) => {
      if (uploading) {
        event.preventDefault();
        setUploadError("لطفاً صبر کنید تا تصویر کامل آپلود شود.");
      }
    }}>
      {attachments.map((attachment) => <input key={attachment.id} type="hidden" name="attachmentId" value={attachment.id} />)}
      {state.status === "error" && state.message && (
        <p className="text-meta text-[var(--danger-text)]" role="alert">{state.message}</p>
      )}

      <fieldset>
        <legend className="mb-2 flex items-center gap-1 text-meta font-medium text-[var(--fg-secondary)]">
          موضوع کلی <span className="text-[var(--danger-text)]" aria-label="الزامی">*</span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {TICKET_CATEGORY_KEYS.map((key) => (
            <label
              key={key}
              className={cn(
                "cursor-pointer rounded-full border px-4 py-2 text-meta font-medium transition-colors",
                "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[var(--brand)]",
                category === key
                  ? "border-[var(--border-brand)] bg-[var(--brand-soft)] text-[var(--brand)]"
                  : "border-[var(--border-subtle)] text-[var(--fg-secondary)] hover:border-[var(--border-default)] hover:text-[var(--fg-primary)]",
              )}
            >
              <input
                type="radio"
                name="category"
                value={key}
                checked={category === key}
                onChange={() => setCategory(key)}
                className="sr-only"
              />
              {TICKET_CATEGORIES[key]}
            </label>
          ))}
        </div>
        {e.category && <p className="mt-2 text-meta text-[var(--danger-text)]" role="alert">{e.category}</p>}
      </fieldset>

      <div className="grid gap-4 md:grid-cols-[1fr_16rem]">
        <Field label="عنوان" htmlFor="t-subject" required error={e.subject}>
          <Input
            id="t-subject"
            defaultValue={state.draft.subject}
            name="subject"
            maxLength={TICKET_SUBJECT_MAX}
            placeholder="مثلاً: پروانهٔ پمپ با مدل من جور نیست"
            invalid={Boolean(e.subject)}
          />
        </Field>
        {orders.length > 0 && (
          <Field label="مربوط به سفارش" htmlFor="t-order" hint="اختیاری">
            <Select id="t-order" name="orderNumber" defaultValue={state.version ? state.draft.orderNumber : (defaultOrder ?? "")}>
              <option value="">هیچ‌کدوم</option>
              {orders.map((o) => (
                <option key={o.number} value={o.number}>{o.label}</option>
              ))}
            </Select>
          </Field>
        )}
      </div>

      <Field
        label="پیام"
        htmlFor="t-body"
        required
        error={e.body}
        hint="مدل دستگاه رو هم بنویسید تا سریع‌تر جواب بگیرید."
      >
        <Textarea
          ref={bodyRef}
          id="t-body"
          defaultValue={state.draft.body}
          name="body"
          rows={6}
          maxLength={TICKET_BODY_MAX}
          onChange={(ev) => setLength(ev.currentTarget.value.length)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.nativeEvent.isComposing || event.shiftKey) return;
            event.preventDefault();
            if (!pending && !uploading) event.currentTarget.form?.requestSubmit();
          }}
          invalid={Boolean(e.body)}
        />
      </Field>

      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-2" aria-label="تصاویر پیوست‌شده">
          {attachments.map((attachment) => (
            <div key={attachment.id} className="group relative size-16 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)]">
              <Image src={attachment.preview} alt={attachment.filename} width={64} height={64} unoptimized className="size-full object-cover" />
              <button
                type="button"
                className="absolute end-1 top-1 grid size-5 place-items-center rounded-full bg-black/70 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100"
                aria-label={`حذف ${attachment.filename}`}
                onClick={() => {
                  void fetch(`/api/tickets/uploads?id=${encodeURIComponent(attachment.id)}`, { method: "DELETE", headers: { "x-ticket-side": "customer" } });
                  URL.revokeObjectURL(attachment.preview);
                  setAttachments((current) => current.filter((item) => item.id !== attachment.id));
                }}
              >×</button>
            </div>
          ))}
        </div>
      )}
      {(uploadError || state.errors?.body || state.status === "error" && state.message) && <p className="text-meta text-[var(--danger-text)]" role="alert">{uploadError ?? state.errors?.body ?? state.message}</p>}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(event) => uploadFiles(event.target.files)} disabled={uploading || pending} />
          <button type="button" className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-2.5 text-micro text-[var(--fg-secondary)] transition-[background-color,border-color,color] hover:border-[var(--border-brand)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand)] disabled:cursor-not-allowed disabled:opacity-40" onClick={() => fileInputRef.current?.click()} disabled={uploading || pending}>
            <span aria-hidden>📎</span> تصویر
          </button>
          <EmojiPicker onSelect={insertEmoji} />
          <span className="num text-micro text-[var(--fg-subtle)]">{toFaDigits(length)} / {toFaDigits(TICKET_BODY_MAX)}</span>
        </div>
        <Button type="submit" size="lg" loading={pending} disabled={uploading}>ارسال تیکت</Button>
      </div>
    </form>
  );
}
