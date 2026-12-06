"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { setPassword, updateProfile, type FormState } from "@/modules/account/actions";

const idle: FormState = { status: "idle" };

export function ProfileForm({
  defaults,
  next,
}: {
  defaults: { fullName: string; email: string; companyName: string; city: string };
  next?: string;
}) {
  const [state, action, pending] = useActionState(updateProfile, idle);
  return (
    <form action={action} className="space-y-5" noValidate>
      {next && <input type="hidden" name="next" value={next} />}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="نام و نام خانوادگی" htmlFor="p-name" required error={state.errors?.fullName}>
          <Input id="p-name" name="fullName" autoComplete="name" defaultValue={defaults.fullName} invalid={Boolean(state.errors?.fullName)} autoFocus={!defaults.fullName} />
        </Field>
        <Field label="ایمیل" htmlFor="p-email" hint="اختیاری" error={state.errors?.email}>
          <Input id="p-email" name="email" type="email" dir="ltr" className="text-start" autoComplete="email" defaultValue={defaults.email} invalid={Boolean(state.errors?.email)} />
        </Field>
        <Field label="اسم مغازه یا شرکت" htmlFor="p-company" hint="اختیاری">
          <Input id="p-company" name="companyName" autoComplete="organization" defaultValue={defaults.companyName} />
        </Field>
        <Field label="شهر" htmlFor="p-city" hint="اختیاری">
          <Input id="p-city" name="city" autoComplete="address-level2" defaultValue={defaults.city} />
        </Field>
      </div>
      <div className="flex items-center gap-4">
        <Button type="submit" loading={pending}>
          ذخیره
        </Button>
        {state.status === "success" && <p className="text-meta text-[var(--ok-text)]" role="status">{state.message}</p>}
      </div>
    </form>
  );
}

export function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const [state, action, pending] = useActionState(setPassword, idle);
  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="text" name="username" autoComplete="username" hidden readOnly />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={hasPassword ? "رمز تازه" : "رمز"} htmlFor="pw" error={state.errors?.password} hint="حداقل ۸ حرف">
          <Input id="pw" name="password" type="password" dir="ltr" className="text-start" autoComplete="new-password" invalid={Boolean(state.errors?.password)} />
        </Field>
        <Field label="تکرار رمز" htmlFor="pw2" error={state.errors?.repeat}>
          <Input id="pw2" name="repeat" type="password" dir="ltr" className="text-start" autoComplete="new-password" invalid={Boolean(state.errors?.repeat)} />
        </Field>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" variant="secondary" loading={pending}>
          {hasPassword ? "عوض کردن رمز" : "گذاشتن رمز"}
        </Button>
        {state.status === "success" && <p className="text-meta text-[var(--ok-text)]" role="status">{state.message}</p>}
      </div>
    </form>
  );
}
