"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";
import { logoutCustomer } from "@/modules/account/actions";

const ITEMS = [
  {
    href: "/account",
    label: "سفارش‌های من",
    match: (p: string) => p === "/account" || p.startsWith("/account/orders"),
    path: "M2.5 4.5 8 1.75l5.5 2.75v7L8 14.25 2.5 11.5v-7ZM2.5 4.5 8 7.25l5.5-2.75M8 7.25v7",
  },
  {
    href: "/account/profile",
    label: "اطلاعات من",
    match: (p: string) => p.startsWith("/account/profile"),
    path: "M8 8a2.75 2.75 0 1 0 0-5.5A2.75 2.75 0 0 0 8 8Zm-5 5.5c.5-2.5 2.5-4 5-4s4.5 1.5 5 4",
  },
];

/** روی دسکتاپ فهرست کناری، روی موبایل زبانه‌های افقی بالای محتوا */
export function AccountNav() {
  const pathname = usePathname() ?? "";

  return (
    <nav aria-label="بخش‌های حساب" className="lg:mt-3">
      <ul className="flex gap-2 overflow-x-auto lg:flex-col lg:gap-1">
        {ITEMS.map((item) => {
          const active = item.match(pathname);
          return (
            <li key={item.href} className="shrink-0">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 whitespace-nowrap rounded-lg border px-3 py-2.5 text-meta transition-colors",
                  active
                    ? "border-[var(--border-brand)] bg-[var(--brand-soft)] font-semibold text-[var(--brand-text)]"
                    : "border-transparent text-[var(--fg-secondary)] hover:bg-[var(--bg-elev-2)] hover:text-[var(--fg-primary)]",
                )}
              >
                <svg viewBox="0 0 16 16" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
                  <path d={item.path} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {item.label}
              </Link>
            </li>
          );
        })}
        {/* خروج روی موبایل کنار زبانه‌ها؛ روی دسکتاپ زیر فهرست است */}
        <li className="shrink-0 lg:hidden">
          <form action={logoutCustomer}>
            <button
              type="submit"
              className="flex items-center gap-2 whitespace-nowrap rounded-lg border border-transparent px-3 py-2.5 text-meta text-[var(--fg-muted)] hover:text-[var(--danger-text)]"
            >
              خروج
            </button>
          </form>
        </li>
      </ul>
    </nav>
  );
}
