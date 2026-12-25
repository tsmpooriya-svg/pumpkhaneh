"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import * as React from "react";

import { LoginClient } from "@/app/(site)/account/login/login-client";
import { AuthPanel, AuthStrip } from "@/components/account/auth-panel";
import { Modal } from "@/components/ui/modal";

import { AccountMenu } from "./account-menu";
import { useAccountState } from "./use-account";

/**
 * آیکون «حساب من» کنار سبد؛ هم‌اندازه و هم‌شکل دکمهٔ سبد.
 * مهمان با کلیک، فرم ورود را همان‌جا در یک پنجره می‌بیند و بعد از ورود روی
 * همان صفحه می‌ماند؛ واردشده با کلیک به پنل حساب می‌رود.
 */
export function AccountButton() {
  const state = useAccountState();
  const account = state?.customer ?? null;
  const [open, setOpen] = React.useState(false);
  const pathname = usePathname();

  /* بعد از ورود، سرور به /account می‌برد؛ با عوض شدن مسیر پنجره بسته می‌شود */
  const [openedAt, setOpenedAt] = React.useState(pathname);
  const [returnTo, setReturnTo] = React.useState("/account");
  if (open && openedAt !== pathname) setOpen(false);
  /* ورود همین‌جا تمام شد (مقصد همین صفحه بود): پنجره بسته و آیکون عوض می‌شود */
  if (open && account) setOpen(false);

  const label = account ? `حساب من${account.fullName ? ` — ${account.fullName}` : ""}` : "ورود / حساب من";
  const canOpenInPlace = Boolean(state && !account && state.login && pathname !== "/account/login");

  if (account) return <AccountMenu account={account} />;

  return (
    <>
      <Link
        href="/account"
        aria-label={label}
        title={label}
        aria-haspopup={canOpenInPlace ? "dialog" : undefined}
        onClick={(e) => {
          if (!canOpenInPlace || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
          e.preventDefault();
          setOpenedAt(pathname);
          // ورود از مودال باید کاربر را به خود پنل حساب ببرد؛ ماندن روی صفحهٔ خانه
          // باعث می‌شد بعد از redirect، وضعیت دکمهٔ هدر همچنان از کشِ مهمان خوانده شود.
          setReturnTo("/account");
          setOpen(true);
        }}
        className="relative grid size-10 place-items-center rounded-md border border-[var(--border-subtle)] text-[var(--fg-muted)] transition-[color,background-color,border-color,box-shadow,transform] duration-300 hover:border-[var(--border-brand)] hover:text-[var(--brand)]"
      >
        <svg viewBox="0 0 20 20" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
          <circle cx="10" cy="7" r="3.2" />
          <path d="M3.8 17c1-3 3.3-4.6 6.2-4.6s5.2 1.6 6.2 4.6" strokeLinecap="round" />
        </svg>
      </Link>

      {state?.login && (
        <Modal open={open} onClose={() => setOpen(false)} size="auth" bare>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="بستن"
            className="absolute left-4 top-4 z-10 grid size-9 place-items-center rounded-md text-[var(--fg-muted)] transition-colors hover:bg-[var(--bg-elev-3)] hover:text-[var(--fg-primary)]"
          >
            <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden>
              <path d="m5 5 10 10M15 5 5 15" strokeLinecap="round" />
            </svg>
          </button>
          {/* همان چیدمان دوستونهٔ صفحهٔ ورود: فرم یک طرف، پنل مسی با باکس‌ها طرف دیگر */}
          <div className="grid lg:min-h-[34rem] lg:grid-cols-2">
            {open && <AuthStrip />}
            <div className="flex items-center justify-center px-5 py-10 sm:px-10">
              <div className="w-full max-w-[25rem]">
                {open && (
                  <LoginClient next={returnTo} otpEnabled={state.login.otp} googleEnabled={state.login.google} googleEmail={null} />
                )}
              </div>
            </div>
            {open && <AuthPanel />}
          </div>
        </Modal>
      )}
    </>
  );
}
