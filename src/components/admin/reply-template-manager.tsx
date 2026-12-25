"use client";

import * as React from "react";
import { useActionState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/field";
import { TICKET_CATEGORIES, TICKET_CATEGORY_KEYS } from "@/modules/support/copy";
import { deleteReplyTemplate, saveReplyTemplate, type TemplateActionState } from "@/modules/support/template-actions";
import type { ReplyTemplate } from "@/modules/support/templates";

const idle: TemplateActionState = { status: "idle" };

export function ReplyTemplateManager({ templates }: { templates: ReplyTemplate[] }) {
  const [editing, setEditing] = React.useState<string | null>(null);

  return (
    <div className="space-y-4">
      <TemplateEditor mode="new" />
      <section className="liquid-glass overflow-hidden rounded-2xl">
        <header className="flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-5 py-4">
          <div>
            <h2 className="font-display text-sm font-bold">قالب‌های ذخیره‌شده</h2>
            <p className="mt-1 text-micro text-[var(--fg-subtle)]">هر تعداد قالب که لازم دارید بسازید؛ نام مشتری هنگام ارسال خودکار جایگزین می‌شود.</p>
          </div>
          <span className="num rounded-full border border-[var(--border-subtle)] px-2.5 py-1 text-micro text-[var(--fg-muted)]">{templates.length} قالب</span>
        </header>
        {templates.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-[var(--fg-muted)]">هنوز قالبی نساخته‌اید. اولین پاسخ آماده را از بالا اضافه کنید.</p>
        ) : (
          <div className="divide-y divide-[var(--border-hairline)]">
            {templates.map((template) => (
              <div key={template.id} className="p-5">
                {editing === template.id ? (
                  <TemplateEditor template={template} mode="edit" onCancel={() => setEditing(null)} />
                ) : (
                  <TemplatePreview template={template} onEdit={() => setEditing(template.id)} />
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function TemplateEditor({ template, mode, onCancel }: { template?: ReplyTemplate; mode: "new" | "edit"; onCancel?: () => void }) {
  const [state, action, pending] = useActionState(saveReplyTemplate, idle);
  const id = `template-${mode}-${template?.id ?? "new"}`;

  return (
    <form action={action} className="liquid-glass rounded-2xl border border-[var(--border-brand)]/50 p-5">
      {template && <input type="hidden" name="id" value={template.id} />}
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-sm font-bold">{mode === "new" ? "ساخت قالب پاسخ جدید" : "ویرایش قالب پاسخ"}</h2>
          <p className="mt-1 text-micro">برای درج خودکار نام مشتری از <code className="num rounded px-1.5 py-0.5">&#123;&#123;customerName&#125;&#125;</code> استفاده کنید.</p>
        </div>
        {mode === "edit" && onCancel && <Button type="button" variant="ghost" size="sm" onClick={onCancel}>انصراف</Button>}
      </div>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem_7rem]">
        <Input id={`${id}-title`} name="title" defaultValue={template?.title} placeholder="مثلاً: پیگیری سفارش" aria-label="عنوان قالب" maxLength={140} />
        <Select id={`${id}-category`} name="category" defaultValue={template?.category ?? ""} aria-label="دسته قالب">
          <option value="">همه موضوع‌ها</option>
          {TICKET_CATEGORY_KEYS.map((key) => <option key={key} value={key}>{TICKET_CATEGORIES[key]}</option>)}
        </Select>
        <Input id={`${id}-position`} name="position" type="number" min={0} defaultValue={template?.position ?? 0} aria-label="ترتیب نمایش" />
      </div>
      <Textarea
        id={`${id}-body`}
        name="body"
        className="mt-3 min-h-32 resize-y"
        defaultValue={template?.body}
        placeholder="سلام {{customerName}} عزیز، …"
        maxLength={4000}
        aria-label="متن قالب"
      />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <label className="flex cursor-pointer items-center gap-2 text-micro text-[var(--fg-muted)]">
          <input type="checkbox" name="isActive" defaultChecked={template?.isActive ?? true} className="size-4 accent-[var(--brand)]" />
          فعال در انتخابگر پاسخ
        </label>
        <div className="flex items-center gap-2">
          {state.status === "error" && <p className="text-micro text-[var(--danger-text)]" role="alert">{state.message ?? Object.values(state.errors ?? {})[0]}</p>}
          {state.status === "success" && <p className="text-micro text-[var(--ok-text)]" role="status">{state.message}</p>}
          <Button type="submit" loading={pending}>{mode === "new" ? "افزودن قالب" : "ذخیره تغییرات"}</Button>
        </div>
      </div>
    </form>
  );
}

function TemplatePreview({ template, onEdit }: { template: ReplyTemplate; onEdit: () => void }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-display text-sm font-bold">{template.title}</h3>
          <span className="rounded-full border border-[var(--border-subtle)] px-2 py-0.5 text-micro text-[var(--fg-subtle)]">
            {template.category ? TICKET_CATEGORIES[template.category] : "همه موضوع‌ها"}
          </span>
          {!template.isActive && <span className="rounded-full border border-[var(--border-subtle)] px-2 py-0.5 text-micro text-[var(--fg-subtle)]">غیرفعال</span>}
        </div>
        <p className="mt-2 whitespace-pre-line text-meta leading-7 text-[var(--fg-secondary)]">{template.body}</p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onEdit}>ویرایش</Button>
        <DeleteTemplateButton id={template.id} title={template.title} />
      </div>
    </div>
  );
}

function DeleteTemplateButton({ id, title }: { id: string; title: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <form action={(formData) => {
      if (!window.confirm(`قالب «${title}» حذف شود؟`)) return;
      startTransition(async () => { await deleteReplyTemplate(formData); });
    }}>
      <input type="hidden" name="id" value={id} />
      <Button type="submit" variant="ghost" size="sm" disabled={pending} className="text-[var(--danger-text)] hover:bg-[var(--danger-soft)]">حذف</Button>
    </form>
  );
}
