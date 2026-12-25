"use client";

import { usePathname } from "next/navigation";
import * as React from "react";

export type AccountSummary = {
  fullName: string;
  phone: string;
  email: string | null;
  companyName: string | null;
  city: string | null;
  /** نشان‌های منوی حساب */
  openOrders?: number;
  unreadTickets?: number;
};

export type LoginOptions = { otp: boolean; google: boolean };

type AccountData = { customer: AccountSummary | null; login?: LoginOptions };

/*
  یک درخواست برای کل صفحه: هدر، پنجرهٔ ورود و فرم استعلام همه از همین قول
  می‌خوانند. ورود و خروج همیشه به/از مسیرهای /account می‌روند، پس هر بار که
  مسیر به /account وارد یا از آن خارج شود، کش تازه می‌شود و هدر عقب نمی‌ماند.
*/
let pending: Promise<AccountData> | null = null;
let lastPath: string | null = null;

let stale = false;

function load(): Promise<AccountData> {
  if (stale) {
    stale = false;
    pending = null;
  }
  pending ??= fetch("/api/account/me", { cache: "no-store", credentials: "same-origin" })
    .then((r) => (r.ok ? r.json() : { customer: null }))
    .then((data: AccountData) => data)
    .catch(() => ({ customer: null }));
  return pending;
}

function syncPath(pathname: string) {
  if (lastPath !== null && lastPath !== pathname) {
    if (lastPath.startsWith("/account") || pathname.startsWith("/account")) pending = null;
  }
  lastPath = pathname;
}

const CHANGED = "pk:account-changed";

export function resetAccountCache() {
  pending = null;
}

/**
 * وقتی فرم ورود فرستاده می‌شود: redirect سرور ممکن است هدر را از نو سوار کند،
 * پس خواندن بعدی حتماً از سرور باشد نه از کش.
 */
export function markAccountStale() {
  stale = true;
}

/** بعد از تلاش ورود/خروج؛ همهٔ مصرف‌کننده‌ها حساب را دوباره می‌خوانند */
export function notifyAccountChanged() {
  pending = null;
  window.dispatchEvent(new Event(CHANGED));
}

function useAccountData(): AccountData | null {
  const pathname = usePathname();
  const [data, setData] = React.useState<AccountData | null>(null);
  React.useEffect(() => {
    syncPath(pathname);
    let alive = true;
    const refresh = () => load().then((value) => alive && setData(value));
    refresh();
    window.addEventListener(CHANGED, refresh);
    return () => {
      alive = false;
      window.removeEventListener(CHANGED, refresh);
    };
  }, [pathname]);
  return data;
}

export function useAccount(): AccountSummary | null {
  return useAccountData()?.customer ?? null;
}

/** وضعیت حساب برای دکمهٔ هدر: هنوز نمی‌دانیم (null)، مهمان با گزینه‌های ورود، یا واردشده */
export function useAccountState() {
  return useAccountData();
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
