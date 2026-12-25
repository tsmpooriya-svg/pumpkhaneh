"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import * as React from "react";

import { useSiteSettings } from "@/components/site/settings-provider";
import { useMounted } from "@/lib/use-mounted";
import { cn, toFaDigits } from "@/lib/utils";
import { useCart, useCartCount } from "@/modules/cart/store";

import { useAccount } from "./use-account";

type NavItem = { href: string; label: string; icon: string; badge?: "orders" | "tickets" };
type Badges = Partial<Record<NonNullable<NavItem["badge"]>, number>>;

const accountItems: NavItem[] = [
  { href: "/account", label: "پیشخوان", icon: "M3 10.5 10 4l7 6.5V16a1 1 0 0 1-1 1h-3.5v-4.5h-5V17H4a1 1 0 0 1-1-1z" },
  { href: "/account/orders", label: "سفارش‌ها", icon: "M4 4h12v12H4zM7 8h6M7 11h6M7 14h3", badge: "orders" },
  { href: "/account/tickets", label: "پشتیبانی", icon: "M4 5h12v8H9l-3.5 3v-3H4zM7.5 8.5h5M7.5 10.5h3", badge: "tickets" },
];

const addressItem: NavItem = {
  href: "/account/addresses",
  label: "آدرس‌ها",
  icon: "M10 17s5-4.6 5-8.5a5 5 0 0 0-10 0C5 12.4 10 17 10 17Zm0-6.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z",
};
const PROFILE_ICON = "M10 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM4 17c.8-3 3.2-4.5 6-4.5s5.2 1.5 6 4.5";

/** روی گوشی فقط بخش‌های خود حساب؛ بقیهٔ لینک‌ها در منوی اصلی سایت هستند */
const mobileItems: NavItem[] = [
  ...accountItems,
  addressItem,
  { href: "/account/profile", label: "مشخصات و رمز", icon: PROFILE_ICON },
];

const settingsItems: NavItem[] = [
  addressItem,
  { href: "/account/profile", label: "مشخصات من", icon: PROFILE_ICON },
  { href: "/account/profile#password", label: "رمز عبور", icon: "M5 9h10v7.5H5zM7 9V6.5a3 3 0 0 1 6 0V9M10 12v1.8" },
  { href: "/account/profile#devices", label: "دستگاه‌های دیگه", icon: "M3 4.5h14v9H3zM7.5 16.5h5M10 13.5v3" },
];

const helpItems: NavItem[] = [
  { href: "/contact", label: "تماس با ما", icon: "M5 3.5h2.5l1.2 3-1.6 1.2a9 9 0 0 0 5.2 5.2l1.2-1.6 3 1.2V15a1.5 1.5 0 0 1-1.6 1.5C8.7 16 4 11.3 3.5 5.1A1.5 1.5 0 0 1 5 3.5Z" },
  { href: "/terms", label: "قوانین و شرایط", icon: "M5.5 3h6l3 3v11h-9zM11.5 3v3h3M8 10h4M8 13h4" },
];

const rowClass = "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors";
const idleClass = "text-[var(--fg-secondary)] hover:bg-[var(--bg-elev-3)] hover:text-[var(--fg-primary)]";

export function AccountNav() {
  const pathname = usePathname();
  const account = useAccount();
  const badges: Badges = { orders: account?.openOrders, tickets: account?.unreadTickets };

  return (
    <>
      <nav
        className="account-mobile-nav mt-3 overflow-x-auto overscroll-x-contain pb-1 lg:hidden"
        aria-label="بخش‌های حساب من"
      >
        <div className="flex min-w-max gap-2 px-1">
          {mobileItems.map((item) => (
            <AccountNavLink key={item.href} item={item} pathname={pathname} badges={badges} mobile />
          ))}
        </div>
      </nav>

      <nav
        data-lenis-prevent
        className="mt-4 hidden max-h-[calc(100dvh-17rem)] min-h-40 space-y-3 overflow-y-auto overscroll-contain [scrollbar-width:thin] lg:block"
        aria-label="حساب من"
      >
        <div className="grid grid-cols-2 gap-2">
          <QuickAction href="/products" label="سفارش تازه" icon="M10 4v12M4 10h12" primary />
          <QuickAction href="/account/tickets/new" label="تیکت تازه" icon="M4 5h12v8H9l-3.5 3v-3H4zM10 7v4M8 9h4" />
        </div>
        <NavGroup label="حساب من">
          {accountItems.map((item) => <AccountNavLink key={item.href} item={item} pathname={pathname} badges={badges} />)}
        </NavGroup>
        <NavGroup label="خرید">
          <CartRow />
          <AccountNavLink
            item={{ href: "/quote", label: "ثبت سفارش", icon: "M4.5 10.5 8 14l7.5-8" }}
            pathname={pathname}
            badges={badges}
          />
        </NavGroup>
        <NavGroup label="تنظیمات">
          {settingsItems.map((item) => <AccountNavLink key={item.href} item={item} pathname={pathname} badges={badges} />)}
        </NavGroup>
        <NavGroup label="راهنما">
          {helpItems.map((item) => <AccountNavLink key={item.href} item={item} pathname={pathname} badges={badges} />)}
        </NavGroup>
      </nav>
    </>
  );
}

function NavGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1 px-3 text-micro font-semibold text-[var(--fg-subtle)]">{label}</p>
      <div className="grid gap-0.5">{children}</div>
    </div>
  );
}

function QuickAction({ href, label, icon, primary = false }: { href: string; label: string; icon: string; primary?: boolean }) {
  return (
    <Link
      href={href}
      className={cn(
        "flex flex-col items-center gap-1.5 rounded-xl border px-2 py-2.5 text-micro font-semibold transition-colors",
        primary
          ? "border-[var(--brand)] bg-[var(--brand)] text-[var(--fg-on-brand)] hover:bg-[var(--brand-hover)]"
          : "border-[var(--border-brand)] bg-[var(--brand-soft)] text-[var(--brand)] hover:border-[var(--brand)]",
      )}
    >
      <NavIcon path={icon} />
      {label}
    </Link>
  );
}

/** سبد خرید صفحهٔ جدا ندارد؛ همان کشوی سبد سایت را باز می‌کند */
function CartRow() {
  const settings = useSiteSettings();
  const open = useCart((state) => state.open);
  const count = useCartCount();
  const mounted = useMounted();
  if (settings && !settings.features.cart) return null;
  return (
    <button type="button" onClick={open} className={cn(rowClass, idleClass)}>
      <NavIcon path="M3 3.500h2l1.6 8.400h8.300L17 6H5.500M8 16h.01M14 16h.01" />
      <span className="truncate">سبد خرید</span>
      {mounted && <CountBadge value={count} />}
    </button>
  );
}

function AccountNavLink({
  item,
  pathname,
  badges,
  mobile = false,
}: {
  item: NavItem;
  pathname: string;
  badges: Badges;
  mobile?: boolean;
}) {
  // لینک‌های #دار به بخشی از همان صفحه می‌روند و خودشان فعال نشان داده نمی‌شوند
  const active =
    !item.href.includes("#") && (item.href === "/account" ? pathname === "/account" : pathname.startsWith(item.href));
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        mobile
          ? "flex min-h-11 shrink-0 items-center gap-2.5 rounded-xl px-3 text-sm font-medium transition-colors"
          : rowClass,
        active
          ? "bg-[var(--brand-soft)] text-[var(--brand)] shadow-[inset_0_0_0_1px_var(--border-brand)]"
          : idleClass,
      )}
    >
      <NavIcon path={item.icon} />
      <span className={mobile ? "whitespace-nowrap" : "truncate"}>{item.label}</span>
      {item.badge && <CountBadge value={badges[item.badge]} />}
    </Link>
  );
}

function CountBadge({ value }: { value?: number }) {
  if (!value) return null;
  return (
    <span className="ms-auto grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-[var(--brand)] px-1.5 text-micro font-bold leading-none text-[var(--fg-on-brand)]">
      {toFaDigits(value)}
    </span>
  );
}

function NavIcon({ path }: { path: string }) {
  return (
    <svg viewBox="0 0 20 20" className="size-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <path d={path} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
