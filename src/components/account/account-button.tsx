"use client";

import Link from "next/link";

import { initials } from "@/lib/utils";

import { useAccount } from "./use-account";

/** آیکون «حساب من» کنار سبد؛ هم‌اندازه و هم‌شکل دکمهٔ سبد */
export function AccountButton() {
  const account = useAccount();
  const label = account ? `حساب من${account.fullName ? ` — ${account.fullName}` : ""}` : "ورود / حساب من";
  return (
    <Link
      href="/account"
      aria-label={label}
      title={label}
      className="relative grid size-10 place-items-center rounded-md border border-[var(--border-subtle)] text-[var(--fg-muted)] transition-all duration-300 hover:border-[var(--border-brand)] hover:text-[var(--brand)]"
    >
      {account?.fullName ? (
        <span className="font-display text-meta font-bold text-[var(--brand)]">{initials(account.fullName)}</span>
      ) : (
        <svg viewBox="0 0 20 20" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
          <circle cx="10" cy="7" r="3.2" />
          <path d="M3.8 17c1-3 3.3-4.6 6.2-4.6s5.2 1.6 6.2 4.6" strokeLinecap="round" />
        </svg>
      )}
    </Link>
  );
}
