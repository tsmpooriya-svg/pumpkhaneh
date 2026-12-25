import type { Metadata } from "next";

import { AccountNav } from "@/components/account/account-nav";
import { getCurrentCustomer } from "@/modules/account/session";
import { logout } from "@/modules/account/actions";
import { initials, toFaDigits } from "@/lib/utils";

export const metadata: Metadata = {
  title: "حساب من",
  robots: { index: false, follow: false },
};

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  /*
    هدایت به صفحهٔ ورود کار خود صفحه‌هاست: layout نشانی جاری را نمی‌داند و
    اگر این‌جا هدایت می‌کرد، مسیر بازگشت (next) همیشه /account می‌شد.
  */
  const customer = await getCurrentCustomer();
  if (!customer) return children;
  const displayName = customer.fullName || "مشتری پمپ خانه";

  return (
    <div className="shell py-5 sm:py-8 lg:pb-14 lg:pt-6">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:me-[calc(-1*clamp(0px,(100vw-var(--shell-max))/2-1rem,14rem))] lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-8">
        <div className="relative z-30 min-w-0 lg:hidden">
          <div className="liquid-glass-sm rounded-2xl border border-[var(--border-subtle)] p-3">
            <div className="flex items-center gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-[var(--border-brand)] bg-[var(--brand-soft)] font-display text-sm font-bold text-[var(--brand)]">
                {customer.fullName ? initials(customer.fullName) : "؟"}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-sm font-bold">{displayName}</p>
                <p dir="ltr" className="num mt-0.5 text-end text-micro text-[var(--fg-muted)]">
                  {toFaDigits(customer.phone)}
                </p>
              </div>
              <form action={logout}>
                <button
                  type="submit"
                  aria-label="خروج از حساب"
                  title="خروج از حساب"
                  className="grid size-11 place-items-center rounded-xl border border-[var(--border-subtle)] text-[var(--fg-muted)] transition-colors hover:border-[var(--danger)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger-text)]"
                >
                  <svg viewBox="0 0 20 20" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                    <path d="M8 4H4.5v12H8M12.5 6.5 9 10l3.5 3.5M9 10h8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </form>
            </div>
          </div>
          <AccountNav />
        </div>

        <aside className="hidden lg:sticky lg:top-28 lg:block lg:self-start">
          <div className="glass rounded-2xl border border-[var(--border-subtle)] p-4">
            <div className="flex items-center gap-3">
              <span className="grid size-12 shrink-0 place-items-center rounded-full border border-[var(--border-brand)] bg-[var(--brand-soft)] font-display text-base font-bold text-[var(--brand)]">
                {customer.fullName ? initials(customer.fullName) : "؟"}
              </span>
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold">{displayName}</p>
                <p dir="ltr" className="num text-end text-meta text-[var(--fg-muted)]">
                  {toFaDigits(customer.phone)}
                </p>
              </div>
            </div>
            <AccountNav />
            <form action={logout} className="mt-3 border-t border-[var(--border-hairline)] pt-2">
              <button
                type="submit"
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-[var(--fg-secondary)] transition-colors hover:bg-[var(--danger-soft)] hover:text-[var(--danger-text)]"
              >
                <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                  <path d="M8 4H4.5v12H8M12.5 6.5 9 10l3.5 3.5M9 10h8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                خروج از حساب
              </button>
            </form>
          </div>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
