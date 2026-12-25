"use client";

import Link from "next/link";
import * as React from "react";

import { logout } from "@/modules/account/actions";
import { initials } from "@/lib/utils";
import type { AccountSummary } from "./use-account";

type MenuItem = { href: string; label: string; hint: string; icon: string };

const primaryItems: MenuItem[] = [
  { href: "/account", label: "پیشخوان حساب", hint: "خلاصه سفارش‌ها و فعالیت‌ها", icon: "M3.5 10 10 4l6.5 6v6.5h-4v-4h-5v4h-4z" },
  { href: "/account/orders", label: "سفارش‌های من", hint: "پیگیری وضعیت سفارش‌ها", icon: "M4 4h12v12H4zM7 8h6M7 11h6M7 14h3" },
  { href: "/account/tickets", label: "پشتیبانی", hint: "گفت‌وگو با کارشناسان", icon: "M4 5h12v8H9l-3.5 3v-3H4zM7.5 8.5h5M7.5 10.5h3" },
];

const secondaryItems: MenuItem[] = [
  { href: "/account/addresses", label: "آدرس‌ها", hint: "مدیریت آدرس‌های ارسال", icon: "M10 17s5-4.6 5-8.5a5 5 0 0 0-10 0C5 12.4 10 17 10 17Zm0-6.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" },
  { href: "/account/profile", label: "پروفایل و امنیت", hint: "اطلاعات تماس و رمز ورود", icon: "M10 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM4 17c.8-3 3.2-4.5 6-4.5s5.2 1.5 6 4.5" },
];

export function AccountMenu({ account }: { account: AccountSummary }) {
  const [open, setOpen] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const name = account.fullName || "مشتری پمپ‌خانه";

  React.useEffect(() => {
    if (!open) return;
    const closeOnOutside = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        aria-label={`باز کردن منوی ${name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="liquid-glass-sm flex size-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] p-1 text-[var(--fg-primary)] transition-[border-color,background-color,box-shadow] hover:border-[var(--border-brand)] hover:bg-[var(--brand-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)] min-[1760px]:h-11 min-[1760px]:w-auto min-[1760px]:min-w-[10rem] min-[1760px]:justify-between min-[1760px]:gap-2 min-[1760px]:rounded-full min-[1760px]:px-1.5 min-[1760px]:ps-2.5"
      >
        <span className="grid size-9 place-items-center rounded-xl border border-[var(--border-brand)] bg-[var(--brand-soft)] text-[var(--brand)] min-[1760px]:hidden">
          <PumpUserIcon />
        </span>
        <span title={name} className="hidden h-8 min-w-20 max-w-40 items-center justify-center rounded-full border border-[var(--border-brand)] bg-[var(--brand-soft)] px-2 font-display text-micro font-bold leading-4 text-[var(--brand)] min-[1760px]:flex">
          <span className="truncate">{name}</span>
        </span>
        <svg viewBox="0 0 20 20" className={`me-0.5 hidden size-3.5 text-[var(--fg-muted)] transition-transform min-[1760px]:block ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
          <path d="m5.5 7.5 4.5 4.5 4.5-4.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div
          role="menu"
          aria-label="منوی حساب کاربری"
          data-lenis-prevent
          className="anim-pop liquid-glass-strong fixed inset-x-2 top-[calc(var(--header-h)+0.5rem)] z-[70] max-h-[calc(100dvh-var(--header-h)-1rem)] overflow-y-auto overscroll-contain rounded-2xl border border-[var(--border-default)] p-2 shadow-[var(--shadow-xl)] md:absolute md:inset-x-auto md:end-0 md:top-[calc(100%+0.65rem)] md:w-[min(21rem,calc(100vw-2rem))]"
        >
          <div className="flex items-center gap-3 border-b border-[var(--border-hairline)] px-3 py-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl border border-[var(--border-brand)] bg-[var(--brand-soft)] font-display text-base font-bold text-[var(--brand)]">
              {initials(name)}
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold text-[var(--fg-primary)]">{name}</p>
              <p dir="ltr" className="mt-0.5 truncate text-micro text-[var(--fg-muted)]">{account.email || account.phone}</p>
            </div>
          </div>

          <div className="py-1.5" role="group" aria-label="دسترسی‌های اصلی">
            {primaryItems.map((item) => <MenuLink key={item.href} item={item} onNavigate={() => setOpen(false)} />)}
          </div>
          <div className="border-t border-[var(--border-hairline)] py-1.5" role="group" aria-label="تنظیمات حساب">
            {secondaryItems.map((item) => <MenuLink key={item.href} item={item} onNavigate={() => setOpen(false)} />)}
          </div>
          <form action={logout} className="border-t border-[var(--border-hairline)] pt-1.5">
            <button
              type="submit"
              role="menuitem"
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start text-sm text-[var(--fg-secondary)] transition-colors hover:bg-[var(--danger-soft)] hover:text-[var(--danger-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)]"
            >
              <Icon path="M8 4H4.5v12H8M12.5 6.5 9 10l3.5 3.5M9 10h8" />
              <span className="flex-1">خروج از حساب</span>
              <span className="text-micro text-[var(--fg-subtle)]">پایان نشست</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

/** نشان آشنای «حساب کاربری» (سر و شانه) با یک قطرهٔ آب روی سینه */
function PumpUserIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-[22px]" fill="currentColor" aria-hidden>
      <circle cx="12" cy="7.2" r="4.4" />
      <path fillRule="evenodd" d="M3.6 21.6c0-5 3.6-8.4 8.4-8.4s8.4 3.4 8.4 8.4c0 .5-.4.9-.9.9h-15c-.5 0-.9-.4-.9-.9ZM12 14.6c1.3 1.5 2 2.5 2 3.6a2 2 0 0 1-4 0c0-1.1.7-2.1 2-3.6Z" />
    </svg>
  );
}

function MenuLink({ item, onNavigate }: { item: MenuItem; onNavigate: () => void }) {
  return (
    <Link
      href={item.href}
      role="menuitem"
      onClick={onNavigate}
      className="group flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-[var(--brand-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)]"
    >
      <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] text-[var(--fg-muted)] transition-colors group-hover:border-[var(--border-brand)] group-hover:text-[var(--brand)]">
        <Icon path={item.icon} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-[var(--fg-primary)]">{item.label}</span>
        <span className="mt-0.5 block truncate text-micro text-[var(--fg-subtle)]">{item.hint}</span>
      </span>
      <svg viewBox="0 0 20 20" className="size-3.5 text-[var(--fg-subtle)] transition-transform group-hover:-translate-x-0.5 group-hover:text-[var(--brand)]" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
        <path d="m8 5 5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </Link>
  );
}

function Icon({ path }: { path: string }) {
  return <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.55" aria-hidden><path d={path} strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
