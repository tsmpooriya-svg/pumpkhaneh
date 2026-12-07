"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const items = [
  { href: "/account", label: "پیشخوان", icon: "M3 10.5 10 4l7 6.5V16a1 1 0 0 1-1 1h-3.5v-4.5h-5V17H4a1 1 0 0 1-1-1z" },
  { href: "/account/orders", label: "سفارش‌ها و استعلام‌ها", icon: "M4 4h12v12H4zM7 8h6M7 11h6M7 14h3" },
  { href: "/account/tickets", label: "پشتیبانی", icon: "M4 5h12v8H9l-3.5 3v-3H4zM7.5 8.5h5M7.5 10.5h3" },
  { href: "/account/addresses", label: "آدرس‌ها", icon: "M10 17s5-4.6 5-8.5a5 5 0 0 0-10 0C5 12.4 10 17 10 17Zm0-6.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" },
  { href: "/account/profile", label: "مشخصات و رمز", icon: "M10 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM4 17c.8-3 3.2-4.5 6-4.5s5.2 1.5 6 4.5" },
];

export function AccountNav() {
  const pathname = usePathname();
  return (
    <nav className="mt-5 grid grid-cols-2 gap-1.5 lg:grid-cols-1" aria-label="حساب من">
      {items.map((item) => {
        const active = item.href === "/account" ? pathname === "/account" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-[var(--brand-soft)] text-[var(--brand)]"
                : "text-[var(--fg-secondary)] hover:bg-[var(--bg-elev-3)] hover:text-[var(--fg-primary)]",
            )}
          >
            <svg viewBox="0 0 20 20" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
              <path d={item.icon} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
