"use client";

import * as React from "react";
import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { toFaDigits } from "@/lib/utils";
import { updateCustomerProfile, type ProfileState } from "@/modules/account/actions";

type Values = {
  fullName: string;
  email: string;
  companyName: string;
  city: string;
  address: string;
  postalCode: string;
};

const initialState: ProfileState = { status: "idle" };

export function ProfileForm({ phone, initial }: { phone: string; initial: Values }) {
  const [state, action, pending] = useActionState(updateCustomerProfile, initialState);
  const [values, setValues] = React.useState(initial);
  const set = (key: keyof Values) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));
  const error = (key: keyof Values) => state.errors?.[key];

  return (
    <form action={action} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] p-6 sm:p-8" noValidate>
      <h2 className="font-display text-xl font-bold">اطلاعات من</h2>
      <p className="mt-1.5 text-meta leading-7 text-[var(--fg-muted)]">
        این اطلاعات برای تماس کارشناس و ارسال سفارش استفاده می‌شه.
      </p>

      <div className="mt-7 grid gap-5 sm:grid-cols-2">
        <Field label="نام و نام خانوادگی" htmlFor="p-name" error={error("fullName")} required>
          <Input id="p-name" name="fullName" value={values.fullName} onChange={set("fullName")} autoComplete="name" invalid={Boolean(error("fullName"))} />
        </Field>
        <Field label="شمارهٔ موبایل" htmlFor="p-phone" hint="شناسهٔ حسابتونه و عوض نمی‌شه.">
          <Input id="p-phone" value={toFaDigits(phone)} dir="ltr" readOnly disabled className="font-mono" />
        </Field>
        <Field label="ایمیل" htmlFor="p-email" error={error("email")}>
          <Input id="p-email" name="email" type="email" dir="ltr" value={values.email} onChange={set("email")} autoComplete="email" invalid={Boolean(error("email"))} />
        </Field>
        <Field label="نام شرکت (اختیاری)" htmlFor="p-company" error={error("companyName")}>
          <Input id="p-company" name="companyName" value={values.companyName} onChange={set("companyName")} autoComplete="organization" />
        </Field>
        <Field label="شهر" htmlFor="p-city" error={error("city")}>
          <Input id="p-city" name="city" value={values.city} onChange={set("city")} autoComplete="address-level2" />
        </Field>
        <Field label="کد پستی" htmlFor="p-postal" error={error("postalCode")}>
          <Input
            id="p-postal"
            name="postalCode"
            inputMode="numeric"
            dir="ltr"
            value={values.postalCode}
            onChange={set("postalCode")}
            autoComplete="postal-code"
            invalid={Boolean(error("postalCode"))}
            className="font-mono"
          />
        </Field>
        <Field label="نشانی کامل" htmlFor="p-address" error={error("address")} className="sm:col-span-2">
          <Textarea id="p-address" name="address" rows={3} value={values.address} onChange={set("address")} autoComplete="street-address" />
        </Field>
      </div>

      {state.message && (
        <p
          role={state.status === "error" ? "alert" : "status"}
          className={
            state.status === "error"
              ? "mt-5 text-meta text-[var(--danger-text)]"
              : "mt-5 text-meta font-medium text-[var(--ok-text)]"
          }
        >
          {state.message}
        </p>
      )}

      <div className="mt-6 flex justify-end">
        <Button type="submit" loading={pending} disabled={pending}>
          {pending ? "در حال ذخیره…" : "ذخیرهٔ اطلاعات"}
        </Button>
      </div>
    </form>
  );
}
