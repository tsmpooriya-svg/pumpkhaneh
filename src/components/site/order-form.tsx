"use client";

import Link from "next/link";
import * as React from "react";
import { useActionState } from "react";

import { Field, Input, Textarea } from "@/components/ui/field";
import { PROVINCES } from "@/lib/constants";
import { cn, formatPrice, toFaDigits } from "@/lib/utils";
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
  const prefill = useCustomerPrefill();
  /*
    پر کردن خودکار فقط اگر کاربر هنوز چیزی ننوشته — تصمیم یک بار گرفته می‌شود و
    دیگر برنمی‌گردد. کلید فیلدها با آن عوض می‌شود تا defaultValue تازه بنشیند.
  */
  const [touched, setTouched] = React.useState(false);
  const [applied, setApplied] = React.useState<Prefill | null>(null);
  const [offered, setOffered] = React.useState<Prefill | null>(null);
  if (prefill && offered !== prefill) {
    setOffered(prefill);
    if (!touched) setApplied(prefill);
  }
  const fieldKey = applied ? "prefilled" : "blank";
  const initialOf = (key: keyof NonNullable<typeof prefill>) => applied?.[key] ?? "";

  React.useEffect(() => {
    if (state.status === "success") onSuccess?.();
  }, [state.status, onSuccess]);

  const subtotal = lines.reduce(
    (sum, line) => sum + (line.unitPrice ? line.unitPrice * line.quantity : 0),
    0,
  );
  const hasUnpriced = lines.some((line) => !line.unitPrice);

  if (state.status === "success") {
    return <OrderSuccess message={state.message!} orderNumber={state.orderNumber} />;
  }

  return (
    <form action={formAction} className="space-y-5" noValidate onInput={touched ? undefined : () => setTouched(true)}>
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
              قیمت بعضی اقلام بعد از بررسی کارشناس اعلام می‌شه.
            </p>
          )}
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="نام و نام خانوادگی" htmlFor="contactName" required error={state.errors?.contactName}>
          <Input
            id="contactName"
            name="contactName"
            defaultValue={state.values?.contactName ?? initialOf("fullName")}
            key={`contactName-${fieldKey}`}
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
          hint="کارشناس ما با همین شماره باهاتون تماس می‌گیره."
        >
          <Input
            id="contactPhone"
            name="contactPhone"
            defaultValue={state.values?.contactPhone ?? initialOf("phone")}
            key={`contactPhone-${fieldKey}`}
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
            defaultValue={state.values?.contactCompany ?? initialOf("companyName")}
            key={`contactCompany-${fieldKey}`}
            placeholder="اختیاری"
          />
        </Field>

        <Field label="استان / شهر" htmlFor="contactCity" hint="برای برآورد هزینه و زمان ارسال">
          <Input
            id="contactCity"
            name="contactCity"
            defaultValue={state.values?.contactCity ?? initialOf("city")}
            key={`contactCity-${fieldKey}`}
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
          defaultValue={state.values?.contactEmail ?? initialOf("email")}
            key={`contactEmail-${fieldKey}`}
          type="email"
          dir="ltr"
          autoComplete="email"
          placeholder="you@company.com"
          className="text-start"
          invalid={Boolean(state.errors?.contactEmail)}
        />
      </Field>

      <Field
        label="توضیحات و شرایط پروژه"
        htmlFor="note"
        hint="هر چی دقیق‌تر بنویسید، پیشنهاد فنی ما دقیق‌تر می‌شه: ارتفاع، دبی لازم، نوع کاربری…"
      >
        <Textarea
          id="note"
          name="note"
          defaultValue={state.values?.note ?? ""}
          rows={4}
          placeholder="مثلاً: ساختمان ۸ طبقه، ۲۴ واحد، نیاز به تثبیت فشار در طبقات بالا…"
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
          "text-[var(--fg-on-brand)] transition-[background-color,border-color,color,box-shadow,opacity] duration-300 hover:bg-[var(--brand-hover)]",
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

function OrderSuccess({ message, orderNumber }: { message: string; orderNumber?: string }) {
  return (
    <div className="anim-pop flex flex-col items-center rounded-lg border border-[color-mix(in_oklab,var(--ok)_40%,transparent)] bg-[var(--ok-soft)] p-8 text-center">
      <span className="mb-5 grid size-16 place-items-center rounded-full border border-[color-mix(in_oklab,var(--ok)_45%,transparent)] bg-[var(--bg-elev-1)]">
        <svg viewBox="0 0 24 24" className="size-8 text-[var(--ok-text)]" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="m5 12.5 4.5 4.5L19 7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>

      <h3 className="font-display text-lg font-bold">درخواست شما ثبت شد</h3>
      <p className="mt-3 max-w-md text-meta leading-8 text-[var(--fg-secondary)]">{message}</p>

      {orderNumber && orderNumber !== "—" && (
        <p className="mt-5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] px-4 py-2.5 font-mono text-sm">
          شماره پرونده:{" "}
          <span className="font-bold text-[var(--brand)]" dir="ltr">
            {orderNumber}
          </span>
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
        {orderNumber && orderNumber !== "—" && (
          <Link
            href={`/track?number=${encodeURIComponent(orderNumber)}`}
            className="inline-flex h-11 items-center rounded-md bg-[var(--brand)] px-5 text-sm font-medium text-[var(--fg-on-brand)] transition-[background-color,border-color,color,box-shadow] hover:bg-[var(--brand-hover)] hover:shadow-[var(--shadow-brand)]"
          >
            پیگیری همین پرونده
          </Link>
        )}
        <Link
          href="/products"
          className="text-sm font-medium text-[var(--brand)] underline-offset-4 hover:underline"
        >
          بازگشت به کاتالوگ محصولات
        </Link>
      </div>
    </div>
  );
}

type Prefill = { fullName: string; phone: string; email: string; companyName: string; city: string };

/** یک درخواست برای کل صفحه، هر چند فرم که باز شود */
let prefillRequest: Promise<Prefill | null> | null = null;

function useCustomerPrefill(): Prefill | null {
  const [value, setValue] = React.useState<Prefill | null>(null);
  React.useEffect(() => {
    let alive = true;
    prefillRequest ??= fetch("/api/account/me", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<{ customer: Prefill | null }>) : { customer: null }))
      .then((b) => b.customer)
      .catch(() => null);
    prefillRequest.then((c) => {
      if (alive) setValue(c);
    });
    return () => {
      alive = false;
    };
  }, []);
  return value;
}
