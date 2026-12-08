"use client";

/**
 * فرم تیکت تازه.
 * ساختار از 21st.dev «Support Ticket Form» (cnippet-dev): دکمه‌های دسته، متن با
 * شمارندهٔ حرف و دکمهٔ ارسال؛ رنگ و کنترل‌ها همان کنترل‌های خود سایت.
 */
import * as React from "react";
import { useActionState } from "react";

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
    <form ref={formRef} key={state.version} action={action} className="space-y-5" noValidate>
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
        hint="مدل دستگاه یا مشخصات پلاک رو هم بنویسید تا سریع‌تر جواب بگیرید."
      >
        <Textarea
          id="t-body"
          defaultValue={state.draft.body}
          name="body"
          rows={6}
          maxLength={TICKET_BODY_MAX}
          onChange={(ev) => setLength(ev.currentTarget.value.length)}
          invalid={Boolean(e.body)}
        />
      </Field>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="num text-micro text-[var(--fg-subtle)]">
          {toFaDigits(length)} / {toFaDigits(TICKET_BODY_MAX)}
        </span>
        <Button type="submit" size="lg" loading={pending}>ارسال تیکت</Button>
      </div>
    </form>
  );
}
