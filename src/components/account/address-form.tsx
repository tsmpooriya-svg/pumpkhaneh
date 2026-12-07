"use client";

import * as React from "react";
import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/field";
import type { CustomerAddress } from "@/db/schema";
import { saveAddress, type FormState } from "@/modules/account/actions";

const idle: FormState = { status: "idle" };

export function AddressForm({
  address,
  defaults,
  onDone,
}: {
  address?: CustomerAddress;
  defaults: { recipientName: string; recipientPhone: string };
  onDone?: () => void;
}) {
  const [state, action, pending] = useActionState(saveAddress, idle);
  const e = state.errors ?? {};

  React.useEffect(() => {
    if (state.status === "success") onDone?.();
  }, [state, onDone]);

  return (
    <form action={action} className="@container space-y-4" noValidate>
      {address && <input type="hidden" name="id" value={address.id} />}
      {state.status === "error" && state.message && (
        <p className="text-meta text-[var(--danger-text)]" role="alert">{state.message}</p>
      )}
      <div className="grid gap-4 @md:grid-cols-2 @2xl:grid-cols-3">
        <Field label="اسم آدرس" htmlFor="a-label" required error={e.label}>
          <Input id="a-label" name="label" placeholder="مغازه، خونه، کارگاه…" defaultValue={address?.label ?? ""} invalid={Boolean(e.label)} />
        </Field>
        <Field label="تحویل‌گیرنده" htmlFor="a-name" required error={e.recipientName}>
          <Input id="a-name" name="recipientName" autoComplete="name" defaultValue={address?.recipientName ?? defaults.recipientName} invalid={Boolean(e.recipientName)} />
        </Field>
        <Field label="شماره تماس" htmlFor="a-phone" required error={e.recipientPhone}>
          <Input id="a-phone" name="recipientPhone" type="tel" dir="ltr" className="text-start font-mono" autoComplete="tel" defaultValue={address?.recipientPhone ?? defaults.recipientPhone} invalid={Boolean(e.recipientPhone)} />
        </Field>
        <Field label="استان" htmlFor="a-province" required error={e.province}>
          <Input id="a-province" name="province" autoComplete="address-level1" defaultValue={address?.province ?? ""} invalid={Boolean(e.province)} />
        </Field>
        <Field label="شهر" htmlFor="a-city" required error={e.city}>
          <Input id="a-city" name="city" autoComplete="address-level2" defaultValue={address?.city ?? ""} invalid={Boolean(e.city)} />
        </Field>
        <Field label="کد پستی" htmlFor="a-postal" hint="اختیاری، ۱۰ رقم" error={e.postalCode}>
          <Input id="a-postal" name="postalCode" inputMode="numeric" dir="ltr" className="text-start font-mono" autoComplete="postal-code" defaultValue={address?.postalCode ?? ""} invalid={Boolean(e.postalCode)} />
        </Field>
      </div>
      <Field label="آدرس کامل" htmlFor="a-address" required error={e.address}>
        <Textarea id="a-address" name="address" rows={2} autoComplete="street-address" defaultValue={address?.address ?? ""} invalid={Boolean(e.address)} />
      </Field>
      <Checkbox name="isDefault" label="آدرس اصلی من باشه" defaultChecked={address?.isDefault ?? false} />
      <div className="flex gap-3">
        <Button type="submit" loading={pending}>ذخیرهٔ آدرس</Button>
        {onDone && (
          <Button type="button" variant="ghost" onClick={onDone}>انصراف</Button>
        )}
      </div>
    </form>
  );
}

/** دکمهٔ «آدرس تازه» که فرم را باز و بسته می‌کند */
export function NewAddress({ defaults, disabled }: { defaults: { recipientName: string; recipientPhone: string }; disabled?: boolean }) {
  const [open, setOpen] = React.useState(false);
  const close = React.useCallback(() => setOpen(false), []);
  if (!open) {
    return (
      <Button onClick={() => setOpen(true)} disabled={disabled} iconStart={<span aria-hidden>+</span>}>
        آدرس تازه
      </Button>
    );
  }
  return (
    <section className="glass rounded-2xl border border-[var(--border-brand)] p-5 sm:p-6">
      <h2 className="mb-4 font-display text-base font-bold">آدرس تازه</h2>
      <AddressForm defaults={defaults} onDone={close} />
    </section>
  );
}

export function EditAddress({ address, defaults }: { address: CustomerAddress; defaults: { recipientName: string; recipientPhone: string } }) {
  const [open, setOpen] = React.useState(false);
  const close = React.useCallback(() => setOpen(false), []);
  return open ? (
    <div className="mt-4 border-t border-[var(--border-hairline)] pt-4">
      <AddressForm address={address} defaults={defaults} onDone={close} />
    </div>
  ) : (
    <button type="button" onClick={() => setOpen(true)} className="text-meta font-medium text-[var(--brand)] hover:underline">
      ویرایش
    </button>
  );
}
