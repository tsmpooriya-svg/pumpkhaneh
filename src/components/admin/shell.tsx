"use client";

import Link from "next/link";
import { BrandMark } from "@/components/ui/brand-mark";
import { usePathname, useRouter } from "next/navigation";
import * as React from "react";

import { ThemeToggle } from "@/components/theme-provider";
import { AmbientBackdrop } from "@/components/ui/ambient-backdrop";
import { siteConfig } from "@/config/site";
import { USER_ROLE, can, isReadOnly, type PermissionKey } from "@/lib/constants";
import type { SessionUser } from "@/lib/auth";
import { cn, initials, toFaDigits } from "@/lib/utils";

import { LogoutButton } from "./logout-button";

type NavItem = {
  href: string;
  title: string;
  permission: PermissionKey;
  icon: React.ReactNode;
  badgeKey?: "orders" | "messages" | "tickets";
};

const icon = (d: string) => (
  <svg viewBox="0 0 20 20" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
    <path d={d} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const navGroups: { label: string; items: NavItem[] }[] = [
  {
    label: "عملیات",
    items: [
      {
        href: "/admin",
        title: "داشبورد",
        permission: "dashboard",
        icon: icon("M3 10.5 10 4l7 6.5M5 9.5V16h10V9.5"),
      },
      {
        href: "/admin/orders",
        title: "سفارش‌ها و استعلام‌ها",
        permission: "orders",
        badgeKey: "orders",
        icon: icon("M4 3h9l3 3v11H4zM7 8h6M7 11.5h6M7 15h3"),
      },
      {
        href: "/admin/customers",
        title: "مشتریان",
        permission: "customers",
        icon: icon("M7 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM2.5 16.5c0-2.5 2-4.5 4.5-4.5s4.5 2 4.5 4.5M13.5 8.5a2 2 0 1 0 0-4M14 12.2c2 .4 3.5 2.1 3.5 4.3"),
      },
      {
        href: "/admin/tickets",
        title: "تیکت‌های پشتیبانی",
        permission: "messages",
        badgeKey: "tickets",
        icon: icon("M3 4.5h14v9H9.5L6 16.5v-3H3zM6.5 8h7M6.5 10.5h4"),
      },
      {
        href: "/admin/tickets/templates",
        title: "قالب‌های پاسخ",
        permission: "messages",
        icon: icon("M4 3.5h12v13H4zM7 7h6M7 10h6M7 13h3"),
      },
      {
        href: "/admin/messages",
        title: "پیام‌های تماس",
        permission: "messages",
        badgeKey: "messages",
        icon: icon("M2.5 5.5h15v9h-15zM3 6l7 4.5L17 6"),
      },
    ],
  },
  {
    label: "کاتالوگ",
    items: [
      {
        href: "/admin/products",
        title: "محصولات",
        permission: "products",
        icon: icon("M10 2.5 17 6v8l-7 3.5L3 14V6zM3 6l7 3.5L17 6M10 9.5v8"),
      },
      {
        href: "/admin/catalog-health",
        title: "سلامت کاتالوگ",
        permission: "products",
        icon: icon("M3 10h3l2-4.5 4 9 2-4.5h3"),
      },
      {
        href: "/admin/categories",
        title: "دسته‌بندی‌ها",
        permission: "categories",
        icon: icon("M3 4.5h5v5H3zM12 4.5h5v5h-5zM3 10.5h5v5H3zM12 10.5h5v5h-5z"),
      },
      {
        href: "/admin/specs",
        title: "مشخصات فنی",
        permission: "products",
        icon: icon("M3 5h14M3 10h14M3 15h9M15.5 13.5v4M13.5 15.5h4"),
      },
      {
        href: "/admin/brands",
        title: "برندها",
        permission: "brands",
        icon: icon("M4 4h6l6 6-6 6-6-6zM7 7h.01"),
      },
    ],
  },
  {
    label: "محتوا",
    items: [
      {
        href: "/admin/posts",
        title: "اخبار و مقالات",
        permission: "posts",
        icon: icon("M4 3.5h9l3 3v10H4zM7 8h6M7 11h6M7 14h4"),
      },
      {
        href: "/admin/projects",
        title: "پروژه‌ها",
        permission: "projects",
        icon: icon("M3 16.5V8l7-4.5L17 8v8.5M7.5 16.5v-5h5v5"),
      },
    ],
  },
  {
    label: "سیستم",
    items: [
      {
        href: "/admin/users",
        title: "کاربران پنل",
        permission: "users",
        icon: icon("M10 9.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM4 17c0-3 2.7-5 6-5s6 2 6 5"),
      },
      {
        href: "/admin/settings",
        title: "تنظیمات",
        permission: "settings",
        icon: icon("M10 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM8.6 2.8h2.8l.4 2 1.7 1 1.9-.7 1.4 2.4-1.5 1.3v2l1.5 1.3-1.4 2.4-1.9-.7-1.7 1-.4 2H8.6l-.4-2-1.7-1-1.9.7-1.4-2.4L4.7 12v-2L3.2 8.7l1.4-2.4 1.9.7 1.7-1z"),
      },
      {
        href: "/admin/analytics",
        title: "آمار بازدید",
        permission: "logs",
        icon: icon("M3.5 16.5V9M8 16.5V4M12.5 16.5v-5M17 16.5V7"),
      },
      {
        href: "/admin/logs",
        title: "لاگ فعالیت‌ها",
        permission: "logs",
        icon: icon("M4 3.5h12v13H4zM7 7h6M7 10h6M7 13h3"),
      },
    ],
  },
];

const ReadOnlyContext = React.createContext(false);

/** نقش فقط-خواندنی: دکمه‌های تغییر نباید نمایش داده شوند. سرور مستقل بررسی می‌کند. */
export function useReadOnly() {
  return React.useContext(ReadOnlyContext);
}

/* -------------------------------------------------------------------------- */
/*  وضعیت جمع‌شدن نوار کناری — در localStorage، بدون setState داخل effect     */
/* -------------------------------------------------------------------------- */
const RAIL_KEY = "pumpkhaneh-admin-rail";
const railListeners = new Set<() => void>();
const railStore = {
  subscribe(cb: () => void) {
    railListeners.add(cb);
    return () => railListeners.delete(cb);
  },
  get() {
    try {
      return localStorage.getItem(RAIL_KEY) === "1";
    } catch {
      return false;
    }
  },
  set(v: boolean) {
    try {
      localStorage.setItem(RAIL_KEY, v ? "1" : "0");
    } catch {
      /* حالت خصوصی */
    }
    railListeners.forEach((l) => l());
  },
};
function useRail() {
  return React.useSyncExternalStore(railStore.subscribe, railStore.get, () => false);
}

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
}

/**
 * پوستهٔ پنل — الهام از «Sidebar» (wensity)، «Animated Sidebar» و «Dashboard
 * Shell» در 21st.dev، با جنس «Liquid Glass».
 *
 *   • نوار کناری شناور و شیشه‌ای که به ریل آیکونی جمع می‌شود
 *   • نشانگر فعال که بین آیتم‌ها می‌لغزد (اندازه‌گیری DOM، نه رندر دوباره)
 *   • نوار بالای شیشه‌ای با عنوان بخش و جستجوی سریع Ctrl+K («Command Search»)
 *   • هر صفحه با یک ورود نرم می‌آید؛ بعد از ورود به پنل، کل پوسته یک‌بار
 *     با انیمیشن «بوت» بالا می‌آید
 */
export function AdminShell({
  user,
  counts,
  children,
}: {
  user: SessionUser;
  counts: { orders: number; messages: number; tickets: number };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const rail = useRail();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement>(null);

  // بستن منوی موبایل هنگام تغییر مسیر — تنظیم state در زمان رندر
  const [lastPath, setLastPath] = React.useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setMobileOpen(false);
  }

  const groups = navGroups
    .map((g) => ({ ...g, items: g.items.filter((item) => can(user.role, item.permission)) }))
    .filter((g) => g.items.length > 0);
  const flat = groups.flatMap((g) => g.items);
  const current = [...flat].reverse().find((i) => isActive(pathname, i.href));

  // انیمیشن «بوت» فقط یک‌بار، درست بعد از ورود
  React.useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    try {
      if (sessionStorage.getItem("pk-just-in") === "1") {
        sessionStorage.removeItem("pk-just-in");
        root.setAttribute("data-boot", "");
        const t = window.setTimeout(() => root.removeAttribute("data-boot"), 1600);
        return () => window.clearTimeout(t);
      }
    } catch {
      /* حالت خصوصی */
    }
  }, []);

  // Ctrl/⌘+K برای جستجوی سریع بخش‌ها
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div ref={rootRef} className="admin-root relative flex min-h-dvh" data-rail={rail ? "" : undefined}>
      <AmbientBackdrop />

      {/* نوار کناری دسکتاپ — شناور و شیشه‌ای */}
      <aside
        className={cn(
          "admin-sidebar liquid-glass sticky top-3 z-30 m-3 me-0 hidden h-[calc(100dvh-1.5rem)] shrink-0 flex-col rounded-[1.5rem] lg:flex",
          "transition-[width] duration-500 [transition-timing-function:var(--ease-out-expo)]",
          rail ? "w-[4.75rem]" : "w-64",
        )}
      >
        <SidebarBody user={user} counts={counts} groups={groups} pathname={pathname} rail={rail} />
      </aside>

      {/* کشوی موبایل */}
      <div
        className={cn("fixed inset-0 z-50 lg:hidden", mobileOpen ? "pointer-events-auto" : "pointer-events-none")}
        aria-hidden={!mobileOpen}
        // بسته که هست پیوندهایش نباید با Tab فوکوس بگیرند (فوکوس روی چیزی نامرئی)؛ همان کار منوی موبایل سایت
        inert={!mobileOpen}
      >
        <div
          onClick={() => setMobileOpen(false)}
          className={cn(
            "absolute inset-0 bg-[var(--bg-scrim)] backdrop-blur-sm transition-opacity duration-300",
            mobileOpen ? "opacity-100" : "opacity-0",
          )}
        />
        <aside
          className={cn(
            "liquid-glass-strong absolute inset-y-3 end-3 flex w-72 flex-col rounded-[1.5rem] transition-transform duration-500",
            "[transition-timing-function:var(--ease-out-expo)]",
            mobileOpen ? "translate-x-0" : "translate-x-[110%] rtl:-translate-x-[110%]",
          )}
        >
          <SidebarBody user={user} counts={counts} groups={groups} pathname={pathname} rail={false} />
        </aside>
      </div>

      {/* ناحیه محتوا */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="admin-header liquid-glass sticky top-3 z-40 mx-3 mt-3 flex h-14 shrink-0 items-center gap-2 rounded-2xl px-2.5 sm:px-3 lg:ms-3">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="باز کردن منو"
            className="grid size-9 place-items-center rounded-xl text-[var(--fg-secondary)] transition-colors hover:bg-[var(--bg-elev-3)] lg:hidden"
          >
            <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M3 5.5h14M3 10h14M3 14.5h14" strokeLinecap="round" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => railStore.set(!rail)}
            aria-label={rail ? "باز کردن نوار کناری" : "جمع کردن نوار کناری"}
            aria-pressed={rail}
            className="hidden size-9 place-items-center rounded-xl text-[var(--fg-secondary)] transition-colors hover:bg-[var(--bg-elev-3)] lg:grid"
          >
            <svg viewBox="0 0 20 20" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
              <rect x="2.5" y="3.5" width="15" height="13" rx="3" />
              <path d="M12.5 3.5v13" />
              <path d={rail ? "M7 8.5 5.5 10 7 11.5" : "M5.5 8.5 7 10l-1.5 1.5"} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          <div className="min-w-0 px-1.5">
            <p className="truncate font-display text-sm font-bold">{current?.title ?? "پنل مدیریت"}</p>
          </div>

          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="liquid-glass-sm ms-auto flex h-9 items-center gap-2 rounded-xl px-3 text-micro text-[var(--fg-muted)] transition-colors hover:text-[var(--fg-primary)] sm:w-60"
          >
            <svg viewBox="0 0 20 20" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
              <circle cx="9" cy="9" r="6" />
              <path d="m13.5 13.5 3.5 3.5" strokeLinecap="round" />
            </svg>
            {/* روی موبایل متن دیدنی پنهان است و دکمه بی‌نام می‌ماند؛ این فقط برای صفحه‌خوان است */}
            <span className="sr-only sm:hidden">رفتن به بخش</span>
            <span className="hidden flex-1 text-start sm:block">رفتن به بخش…</span>
            <kbd className="hidden rounded-md border border-[var(--border-subtle)] px-1.5 font-mono text-label sm:block">Ctrl K</kbd>
          </button>

          <Link
            href="/"
            target="_blank"
            aria-label="مشاهده سایت"
            className="grid size-9 place-items-center rounded-xl text-[var(--fg-secondary)] transition-colors hover:bg-[var(--bg-elev-3)] hover:text-[var(--brand)]"
          >
            <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
              <path d="M6 3h7v7M13 3 6.5 9.5M11 10.5V13H3V5h2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
          <ThemeToggle />
        </header>

        <main className="min-w-0 flex-1 p-3 pt-5 sm:p-5 lg:p-7">
          <div key={pathname} className="admin-page">
            <ReadOnlyContext.Provider value={isReadOnly(user.role)}>{children}</ReadOnlyContext.Provider>
          </div>
        </main>
      </div>

      {paletteOpen && <AdminPalette items={flat} counts={counts} onClose={() => setPaletteOpen(false)} />}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  بدنهٔ نوار کناری                                                           */
/* -------------------------------------------------------------------------- */

function SidebarBody({
  user,
  counts,
  groups,
  pathname,
  rail,
}: {
  user: SessionUser;
  counts: { orders: number; messages: number; tickets: number };
  groups: { label: string; items: NavItem[] }[];
  pathname: string;
  rail: boolean;
}) {
  const navRef = React.useRef<HTMLElement>(null);
  const pillRef = React.useRef<HTMLSpanElement>(null);

  // نشانگر فعال: جای آیتم فعال را اندازه می‌گیرد و فقط transform را می‌نویسد
  React.useLayoutEffect(() => {
    const nav = navRef.current;
    const pill = pillRef.current;
    if (!nav || !pill) return;
    const place = () => {
      const el = nav.querySelector<HTMLElement>('[aria-current="page"]');
      if (!el) {
        pill.style.opacity = "0";
        return;
      }
      pill.style.opacity = "1";
      pill.style.height = `${el.offsetHeight}px`;
      pill.style.transform = `translateY(${el.offsetTop}px)`;
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(nav);
    return () => ro.disconnect();
  }, [pathname, rail]);

  return (
    <>
      <div className={cn("flex h-16 shrink-0 items-center gap-2.5 px-4", rail && "justify-center px-0")}>
        <BrandMark className="size-10" />
        {!rail && (
          <div className="min-w-0 leading-none">
            <p className="truncate font-display text-sm font-bold">{siteConfig.name}</p>
            <p className="mt-1 font-mono text-label tracking-[0.2em] text-[var(--fg-subtle)]">ADMIN CONSOLE</p>
          </div>
        )}
      </div>

      <nav ref={navRef} className="relative flex-1 space-y-5 overflow-y-auto px-3 py-3" aria-label="ناوبری پنل">
        {/* نشانگر لغزان آیتم فعال */}
        <span
          ref={pillRef}
          aria-hidden
          className="admin-pill liquid-glass-sm pointer-events-none absolute inset-x-3 top-0 rounded-xl opacity-0"
        />

        {groups.map((group) => (
          <div key={group.label}>
            {rail ? (
              <hr className="mx-auto mb-2 w-6 border-[var(--border-subtle)]" />
            ) : (
              <p className="mb-1.5 px-3 text-micro text-[var(--fg-subtle)]">{group.label}</p>
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = isActive(pathname, item.href);
                const badge = item.badgeKey ? counts[item.badgeKey] : 0;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      title={rail ? item.title : undefined}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative z-[1] flex items-center gap-3 rounded-xl px-3 py-2.5 text-meta transition-colors duration-200",
                        rail && "justify-center px-0",
                        active
                          ? "font-medium text-[var(--brand)]"
                          : "text-[var(--fg-secondary)] hover:bg-[color-mix(in_oklab,var(--bg-elev-3)_60%,transparent)] hover:text-[var(--fg-primary)]",
                      )}
                    >
                      <span className={cn("relative", active ? "text-[var(--brand)]" : "text-[var(--fg-subtle)]")}>
                        {item.icon}
                        {rail && badge > 0 && (
                          <span className="absolute -end-1.5 -top-1.5 size-2 rounded-full bg-[var(--brand)] ring-2 ring-[var(--bg-base)]" />
                        )}
                      </span>
                      {!rail && <span className="flex-1 truncate">{item.title}</span>}
                      {!rail && badge > 0 && (
                        <span className="grid min-w-5 place-items-center rounded-full bg-[var(--brand)] px-1.5 py-0.5 font-mono text-micro font-bold text-[var(--fg-on-brand)]">
                          {toFaDigits(badge)}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-[var(--border-hairline)] p-2.5">
        <Link
          href="/admin/profile"
          title={rail ? user.name : undefined}
          className={cn("flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-[var(--bg-elev-3)]", rail && "justify-center")}
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--brand)] font-display text-xs font-bold text-[var(--fg-on-brand)]">
            {initials(user.name)}
          </span>
          {!rail && (
            <span className="min-w-0 flex-1">
              <span className="block truncate text-meta font-medium">{user.name}</span>
              <span className="block truncate text-micro text-[var(--fg-subtle)]">{USER_ROLE[user.role].label}</span>
            </span>
          )}
          <span className="sr-only">حساب کاربری</span>
        </Link>
        <LogoutButton compact={rail} />
      </div>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*  جستجوی سریع بخش‌ها — «Command Search» از 21st.dev                         */
/* -------------------------------------------------------------------------- */

function AdminPalette({
  items,
  counts,
  onClose,
}: {
  items: NavItem[];
  counts: { orders: number; messages: number; tickets: number };
  onClose: () => void;
}) {
  const router = useRouter();
  const [q, setQ] = React.useState("");
  const [active, setActive] = React.useState(0);
  const list = items.filter((i) => !q.trim() || i.title.includes(q.trim()));
  const index = Math.min(active, Math.max(0, list.length - 1));

  React.useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const go = (href: string) => {
    onClose();
    router.push(href);
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center p-4 pt-[14vh]" role="dialog" aria-modal="true" aria-label="رفتن به بخش">
      <button type="button" className="anim-fade-in absolute inset-0 cursor-default bg-[var(--bg-scrim-soft)] backdrop-blur-sm" onClick={onClose} aria-label="بستن جستجوی بخش" />
      <div className="anim-pop liquid-glass-strong relative w-full max-w-lg overflow-hidden rounded-2xl">
        <div className="flex items-center gap-3 border-b border-[var(--border-hairline)] px-4">
          <svg viewBox="0 0 20 20" className="size-5 shrink-0 text-[var(--brand)]" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
            <circle cx="9" cy="9" r="6" />
            <path d="m13.5 13.5 3.5 3.5" strokeLinecap="round" />
          </svg>
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((i) => Math.min(i + 1, list.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((i) => Math.max(i - 1, 0));
              } else if (e.key === "Enter" && list[index]) {
                go(list[index].href);
              } else if (e.key === "Escape") {
                onClose();
              }
            }}
            placeholder="نام بخش، مثلاً سفارش‌ها"
            aria-label="جستجوی بخش"
            className="h-14 flex-1 bg-transparent text-base placeholder:text-[var(--fg-subtle)] focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)] focus-visible:outline-none"
          />
          <kbd className="rounded-md border border-[var(--border-subtle)] px-1.5 font-mono text-label text-[var(--fg-subtle)]">Esc</kbd>
        </div>
        <ul className="max-h-[50vh] overflow-y-auto p-2">
          {list.map((item, i) => {
            const badge = item.badgeKey ? counts[item.badgeKey] : 0;
            return (
              <li key={item.href}>
                <button
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onClick={() => go(item.href)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start text-meta transition-colors",
                    i === index ? "bg-[var(--brand-soft)] text-[var(--brand-text)]" : "text-[var(--fg-secondary)]",
                  )}
                >
                  <span className={i === index ? "text-[var(--brand)]" : "text-[var(--fg-subtle)]"}>{item.icon}</span>
                  <span className="flex-1">{item.title}</span>
                  {badge > 0 && <span className="font-mono text-micro">{toFaDigits(badge)} جدید</span>}
                </button>
              </li>
            );
          })}
          {list.length === 0 && <li className="px-3 py-8 text-center text-meta text-[var(--fg-subtle)]">بخشی با این نام نیست.</li>}
        </ul>
      </div>
    </div>
  );
}
