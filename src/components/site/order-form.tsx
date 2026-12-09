"use client";

import Link from "next/link";
import * as React from "react";
import { useActionState } from "react";

import { useAccountPrefill } from "@/components/account/use-account";
import { Field, Input, Textarea } from "@/components/ui/field";
import { PROVINCES } from "@/lib/constants";
import { cn, formatDateTime, formatPrice, toFaDigits } from "@/lib/utils";
import { createOrder, type OrderActionState } from "@/modules/orders/actions";

export type OrderLineInput = {
  productId?: string;
  productName: string;
  productSku?: string | null;
  productSlug?: string | null;
  imageUrl?: string | null;
  unit?: string;
  unitPrice?: number | null;
  quantity: number;
};

const initialState: OrderActionState = { status: "idle" };

/**
 * فرم ثبت سفارش / استعلام قیمت.
 *
 * از useActionState استفاده می‌کند: فرم بدون جاوااسکریپت هم کار می‌کند
 * (progressive enhancement) و با جاوااسکریپت، وضعیت pending و خطاهای فیلدی
 * بدون رفرش صفحه نمایش داده می‌شوند.
 */
export function OrderForm({
  lines,
  type = "QUOTE",
  source = "PRODUCT_PAGE",
  onSuccess,
  compact,
}: {
  lines: OrderLineInput[];
  type?: "QUOTE" | "ORDER";
  source?: "PRODUCT_PAGE" | "CART" | "CONTACT_FORM";
  onSuccess?: () => void;
  compact?: boolean;
}) {
  const [state, formAction, pending] = useActionState(createOrder, initialState);
  // مشتری واردشده دوباره اسم و شماره تایپ نمی‌کند
  const formRef = React.useRef<HTMLFormElement>(null);
  useAccountPrefill(formRef);

  React.useEffect(() => {
    if (state.status === "success") onSuccess?.();
  }, [state.status, onSuccess]);

  /*
    ثبت ناموفق: مکان‌نما به اولین خانهٔ غلط می‌رود. روی موبایل پیام خطا ممکن
    است بالاتر از جایی باشد که کاربر دکمه را زده، و بدون این، فقط می‌بیند که
    «هیچ اتفاقی نیفتاد».
  */
  React.useEffect(() => {
    if (!state.errors) return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [state]);

  const subtotal = lines.reduce(
    (sum, line) => sum + (line.unitPrice ? line.unitPrice * line.quantity : 0),
    0,
  );
  const hasUnpriced = lines.some((line) => !line.unitPrice);

  if (state.status === "success") {
    return (
      <OrderSuccess
        message={state.message!}
        orderNumber={state.orderNumber}
        type={type}
        itemCount={lines.length}
        subtotal={subtotal}
        hasUnpriced={hasUnpriced}
      />
    );
  }

  return (
    <form ref={formRef} action={formAction} className="space-y-5" noValidate>
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="source" value={source} />
      <input type="hidden" name="items" value={JSON.stringify(lines)} />

      {/* honeypot ضد ربات — برای کاربران نامرئی است */}
      <div className="sr-only" aria-hidden>
        <label htmlFor="website-hp">وب‌سایت</label>
        <input id="website-hp" type="text" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      {/* خلاصه اقلام */}
      {!compact && (
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] p-4">
          <p className="mb-3 text-meta font-medium text-[var(--fg-secondary)]">
            اقلام درخواست ({toFaDigits(lines.length)} قلم)
          </p>
          <ul className="space-y-2.5">
            {lines.map((line, index) => (
              <li key={`${line.productId ?? index}`} className="flex items-start justify-between gap-3 text-meta">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[var(--fg-primary)]">{line.productName}</span>
                  <span className="mt-0.5 block font-mono text-micro text-[var(--fg-subtle)]">
                    {toFaDigits(line.quantity)} {line.unit ?? "دستگاه"}
                  </span>
                </span>
                <span className="shrink-0 text-[var(--fg-muted)]">
                  {line.unitPrice ? formatPrice(line.unitPrice * line.quantity) : "استعلامی"}
                </span>
              </li>
            ))}
          </ul>
          {subtotal > 0 && (
            <div className="mt-4 flex items-center justify-between border-t border-[var(--border-hairline)] pt-3">
              <span className="text-meta text-[var(--fg-muted)]">جمع اقلام قیمت‌دار</span>
              <span className="font-display text-base font-bold">{formatPrice(subtotal)}</span>
            </div>
          )}
          {hasUnpriced && (
            <p className="mt-3 text-micro leading-6 text-[var(--fg-subtle)]">
              قیمت بعضی اقلام رو بعد از چک کردن می‌گیم.
            </p>
          )}
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="نام و نام خانوادگی" htmlFor="contactName" required error={state.errors?.contactName}>
          <Input
            id="contactName"
            name="contactName"
            defaultValue={state.values?.contactName ?? ""}
            autoComplete="name"
            placeholder="مثلاً: رضا کاظمی"
            invalid={Boolean(state.errors?.contactName)}
            required
          />
        </Field>

        <Field
          label="شماره تماس"
          htmlFor="contactPhone"
          required
          error={state.errors?.contactPhone}
          hint="با همین شماره باهاتون تماس می‌گیریم."
        >
          <Input
            id="contactPhone"
            name="contactPhone"
            defaultValue={state.values?.contactPhone ?? ""}
            type="tel"
            inputMode="tel"
            dir="ltr"
            autoComplete="tel"
            placeholder="09121234567"
            className="text-start font-mono"
            invalid={Boolean(state.errors?.contactPhone)}
            required
          />
        </Field>

        <Field label="نام شرکت" htmlFor="contactCompany" hint="اختیاری — برای صدور پیش‌فاکتور رسمی">
          <Input
            id="contactCompany"
            name="contactCompany"
            autoComplete="organization"
            defaultValue={state.values?.contactCompany ?? ""}
            placeholder="اختیاری"
          />
        </Field>

        <Field label="استان / شهر" htmlFor="contactCity" hint="برای برآورد هزینه و زمان ارسال">
          <Input
            id="contactCity"
            name="contactCity"
            defaultValue={state.values?.contactCity ?? ""}
            list="province-list"
            placeholder="اختیاری"
            autoComplete="address-level1"
          />
          <datalist id="province-list">
            {PROVINCES.map((province) => (
              <option key={province} value={province} />
            ))}
          </datalist>
        </Field>
      </div>

      <Field
        label="ایمیل"
        htmlFor="contactEmail"
        error={state.errors?.contactEmail}
        hint="اختیاری — پیش‌فاکتور به این ایمیل هم فرستاده می‌شه."
      >
        <Input
          id="contactEmail"
          name="contactEmail"
          defaultValue={state.values?.contactEmail ?? ""}
          type="email"
          dir="ltr"
          autoComplete="email"
          placeholder="you@company.com"
          className="text-start"
          invalid={Boolean(state.errors?.contactEmail)}
        />
      </Field>

      <Field
        label="توضیحات"
        htmlFor="note"
        hint="مدل دستگاه، کد قطعهٔ قبلی یا مشکلی که داره. هر چی بیشتر بنویسید، زودتر به جواب می‌رسیم."
      >
        <Textarea
          id="note"
          name="note"
          defaultValue={state.values?.note ?? ""}
          rows={4}
          placeholder="مثلاً: پمپ پنتاکس CM، از پشتش آب می‌چکه. قطر شفت ۱۶…"
        />
      </Field>

      {state.status === "error" && state.message && (
        <p
          role="alert"
          className="rounded-md border border-[color-mix(in_oklab,var(--danger)_40%,transparent)] bg-[var(--danger-soft)] p-3.5 text-meta leading-7 text-[var(--danger-text)]"
        >
          {state.message}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className={cn(
          "flex h-12 w-full items-center justify-center gap-2 rounded-md bg-[var(--brand)] text-sm font-medium",
          "text-[var(--fg-on-brand)] transition-all duration-300 hover:bg-[var(--brand-hover)]",
          "hover:shadow-[var(--shadow-brand)] disabled:opacity-60",
        )}
      >
        {pending ? (
          <>
            <span className="anim-spin size-4 rounded-full border-2 border-current border-t-transparent" aria-hidden />
            در حال ثبت…
          </>
        ) : type === "QUOTE" ? (
          "ثبت درخواست استعلام قیمت"
        ) : (
          "ثبت سفارش"
        )}
      </button>

      <p className="text-center text-micro leading-6 text-[var(--fg-subtle)]">
        با ثبت این فرم، اطلاعاتتون فقط برای پیگیری همین درخواست استفاده می‌شه.
      </p>
    </form>
  );
}

/**
 * کارت تأیید درخواست — از «Order Confirmation Card» در 21st.dev
 * (https://21st.dev/@kavikatiyar/components/order-confirmation-card)، با تم مسی سایت
 * و بی framer-motion: تیک با کشیده‌شدن خط ظاهر می‌شود و ردیف‌ها پشت سر هم بالا می‌آیند.
 */
function OrderSuccess({
  message,
  orderNumber,
  type,
  itemCount,
  subtotal,
  hasUnpriced,
}: {
  message: string;
  orderNumber?: string;
  type: "QUOTE" | "ORDER";
  itemCount: number;
  subtotal: number;
  hasUnpriced: boolean;
}) {
  // لحظهٔ ثبت؛ فقط بعد از پاسخ سرور ساخته می‌شود، پس ناهمخوانی هیدریشن ندارد
  const [submittedAt] = React.useState(() => formatDateTime(new Date()));

  /*
    فرم بلند جایش را به این کارت کوتاه می‌دهد؛ روی موبایل صفحه همان‌جا که دکمه
    زده شده می‌ماند و مشتری به‌جای تأییدیه، پاورقی را می‌بیند. پس کارت به دید
    آورده می‌شود (در پنجرهٔ استعلام هم داخل همان پنجره).
  */
  const cardRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const { top, bottom } = card.getBoundingClientRect();
    if (top < 0 || bottom > window.innerHeight) card.scrollIntoView({ block: "center" });
  }, []);
  const rows: { label: string; value: React.ReactNode; mono?: boolean }[] = [];
  if (orderNumber && orderNumber !== "—") rows.push({ label: "شماره پیگیری", value: orderNumber, mono: true });
  rows.push({ label: "نوع درخواست", value: type === "QUOTE" ? "استعلام قیمت" : "سفارش" });
  if (itemCount > 0) rows.push({ label: "اقلام", value: `${toFaDigits(itemCount)} قلم` });
  rows.push({ label: "تاریخ و ساعت", value: submittedAt });

  return (
    <div ref={cardRef} className="confirm-card anim-pop mx-auto w-full max-w-md rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] p-6 shadow-[var(--shadow-lg)] sm:p-8">
      <div className="flex flex-col items-center text-center">
        <span className="confirm-check mb-5 grid size-14 place-items-center rounded-full border-2 border-[var(--ok)] text-[var(--ok-text)]">
          <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
            <path d="m5 12.5 4.5 4.5L19 7" strokeLinecap="round" strokeLinejoin="round" pathLength={1} />
          </svg>
        </span>
        <h3 className="font-display text-xl font-bold leading-9">درخواست شما ثبت شد</h3>
        <p className="mt-2 max-w-sm text-meta leading-7 text-[var(--fg-muted)]">{message}</p>
      </div>

      <dl className="mt-6">
        {rows.map((row, index) => (
          <div
            key={row.label}
            className="confirm-row flex items-center justify-between gap-4 border-b border-[var(--border-hairline)] py-3.5 text-meta"
            style={{ animationDelay: `${180 + index * 70}ms` }}
          >
            <dt className="text-[var(--fg-subtle)]">{row.label}</dt>
            <dd className={cn("text-[var(--fg-secondary)]", row.mono && "font-mono font-bold text-[var(--brand-text)]")}>
              {row.value}
            </dd>
          </div>
        ))}
        <div
          className="confirm-row flex items-center justify-between gap-4 pt-4"
          style={{ animationDelay: `${180 + rows.length * 70}ms` }}
        >
          <dt className="text-sm font-bold">جمع</dt>
          <dd className="font-display text-lg font-bold">
            {subtotal > 0 ? formatPrice(subtotal) : "بعد از بررسی خبر می‌دیم"}
            {subtotal > 0 && hasUnpriced && (
              <span className="block text-micro font-normal text-[var(--fg-subtle)]">+ اقلام استعلامی</span>
            )}
          </dd>
        </div>
      </dl>

      <Link
        href="/products"
        className="press mt-6 flex h-12 w-full items-center justify-center rounded-md bg-[var(--brand)] text-sm font-medium text-[var(--fg-on-brand)] transition-[background-color,box-shadow] duration-300 hover:bg-[var(--brand-hover)] hover:shadow-[var(--shadow-brand)]"
      >
        برگشت به محصولات
      </Link>
      {/*
        سفارش مهمان با همین شماره به حساب مشتری وصل می‌شود؛ فقط باید بداند که
        می‌تواند با ورود پیامکی وضعیت را ببیند، به‌جای زنگ زدن یا گم کردن شماره.
      */}
      <p className="mt-4 text-center text-meta leading-7 text-[var(--fg-muted)]">
        وضعیت این درخواست رو هر وقت خواستید با همین شمارهٔ موبایل در{" "}
        <Link
          href="/account/orders"
          className="font-medium text-[var(--brand-text)] underline-offset-4 hover:underline"
        >
          حساب من
        </Link>{" "}
        ببینید.
      </p>
    </div>
  );
}
