"use client";

import * as React from "react";

export type AccountSummary = {
  fullName: string;
  phone: string;
  email: string | null;
  companyName: string | null;
  city: string | null;
};

/*
  یک درخواست برای کل صفحه: هدر و فرم استعلام هر دو از همین قول می‌خوانند.
  بعد از ورود یا خروج صفحه کامل عوض می‌شود (redirect)، پس کش ماندگار مشکلی
  نمی‌سازد؛ با این حال هر ناوبری کلاینتی به /account آن را تازه می‌کند.
*/
let pending: Promise<AccountSummary | null> | null = null;

function load(): Promise<AccountSummary | null> {
  pending ??= fetch("/api/account/me", { cache: "no-store", credentials: "same-origin" })
    .then((r) => (r.ok ? r.json() : { customer: null }))
    .then((data: { customer: AccountSummary | null }) => data.customer)
    .catch(() => null);
  return pending;
}

export function resetAccountCache() {
  pending = null;
}

export function useAccount(): AccountSummary | null {
  const [account, setAccount] = React.useState<AccountSummary | null>(null);
  React.useEffect(() => {
    let alive = true;
    load().then((value) => alive && setAccount(value));
    return () => {
      alive = false;
    };
  }, []);
  return account;
}

/**
 * فیلدهای خالی فرم استعلام را از حساب پر می‌کند؛ چیزی را که کاربر تایپ کرده
 * دست نمی‌زند.
 */
export function useAccountPrefill(formRef: React.RefObject<HTMLFormElement | null>) {
  const account = useAccount();
  React.useEffect(() => {
    const form = formRef.current;
    if (!form || !account) return;
    const values: Record<string, string | null> = {
      contactName: account.fullName || null,
      contactPhone: account.phone,
      contactEmail: account.email,
      contactCompany: account.companyName,
      contactCity: account.city,
    };
    for (const [name, value] of Object.entries(values)) {
      const field = form.elements.namedItem(name);
      if (value && field instanceof HTMLInputElement && !field.value) field.value = value;
    }
  }, [account, formRef]);
}
