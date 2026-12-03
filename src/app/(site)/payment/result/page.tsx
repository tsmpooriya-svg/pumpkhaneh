import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";

import { Section } from "@/components/site/section";
import { db } from "@/db";
import { orders, payments } from "@/db/schema";
import { pageMetadata } from "@/lib/seo";
import { cn, formatDateTime, formatPrice } from "@/lib/utils";
import { getSiteSettings } from "@/modules/settings/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({
  title: "نتیجهٔ پرداخت",
  path: "/payment/result",
  noIndex: true,
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type View = {
  tone: "ok" | "danger" | "warn";
  title: string;
  body: string;
  number?: string;
  amount?: number;
  refId?: string | null;
  paidAt?: Date | null;
};

const STATE_VIEWS: Record<string, View> = {
  busy: {
    tone: "warn",
    title: "چند لحظه صبر کنید",
    body: "تلاش‌های پرداخت زیاد شد. چند دقیقهٔ دیگه دوباره از صفحهٔ پیگیری امتحان کنید.",
  },
  disabled: {
    tone: "warn",
    title: "پرداخت آنلاین فعلاً فعال نیست",
    body: "برای پرداخت این پیش‌فاکتور با کارشناس فروش تماس بگیرید تا راه پرداخت رو هماهنگ کنه.",
  },
  unavailable: {
    tone: "warn",
    title: "این پرونده الان قابل پرداخت نیست",
    body: "ممکنه قبلاً پرداخت شده باشه، اعتبار پیش‌فاکتورش تموم شده باشه یا هنوز قیمتش اعلام نشده باشه. وضعیت دقیق رو در صفحهٔ پیگیری ببینید.",
  },
};

async function loadView(pid: string | undefined, state: string | undefined): Promise<View> {
  if (!pid || !UUID.test(pid)) return STATE_VIEWS[state ?? ""] ?? STATE_VIEWS.unavailable!;

  const [row] = await db
    .select({
      status: payments.status,
      amount: payments.amount,
      refId: payments.refId,
      paidAt: payments.paidAt,
      number: orders.number,
    })
    .from(payments)
    .innerJoin(orders, eq(orders.id, payments.orderId))
    .where(eq(payments.id, pid))
    .limit(1);

  if (!row) return STATE_VIEWS.unavailable!;

  if (row.status === "PAID") {
    return {
      tone: "ok",
      title: "پرداخت با موفقیت انجام شد",
      body: "سفارشتون تأیید شد و کارشناس ما آماده‌سازی رو شروع می‌کنه. کد پیگیری پایین رو نگه دارید.",
      number: row.number,
      amount: row.amount,
      refId: row.refId,
      paidAt: row.paidAt,
    };
  }
  if (row.status === "PENDING") {
    return {
      tone: "warn",
      title: "پرداخت هنوز نهایی نشده",
      body: "اگه مبلغ از حسابتون کم شده و تا ۷۲ ساعت به پرونده نرسید، بانک خودکار برش می‌گردونه. می‌تونید از صفحهٔ پیگیری دوباره امتحان کنید.",
      number: row.number,
      amount: row.amount,
    };
  }
  return {
    tone: "danger",
    title: "پرداخت انجام نشد",
    body: "پرداخت لغو شد یا بانک تأییدش نکرد. اگه مبلغی از حسابتون کم شده، حداکثر تا ۷۲ ساعت خودکار برمی‌گرده. می‌تونید دوباره امتحان کنید.",
    number: row.number,
    amount: row.amount,
  };
}

export default async function PaymentResultPage({
  searchParams,
}: {
  searchParams: Promise<{ pid?: string; state?: string }>;
}) {
  const [{ pid, state }, settings] = await Promise.all([searchParams, getSiteSettings()]);
  const view = await loadView(typeof pid === "string" ? pid : undefined, typeof state === "string" ? state : undefined);

  const toneClass = {
    ok: "bg-[var(--ok-chip)] text-[var(--ok-text)] border-[color-mix(in_oklab,var(--ok)_35%,transparent)]",
    warn: "bg-[var(--warn-chip)] text-[var(--warn-text)] border-[color-mix(in_oklab,var(--warn)_35%,transparent)]",
    danger: "bg-[var(--danger-chip)] text-[var(--danger-text)] border-[color-mix(in_oklab,var(--danger)_35%,transparent)]",
  }[view.tone];

  return (
    <Section>
      <div className="shell">
        <div className="anim-pop mx-auto max-w-lg overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-elev-1)] text-center shadow-[var(--shadow-lg)]">
          <div className="blueprint px-6 pb-6 pt-10">
            <span
              className={cn(
                "mx-auto grid size-16 place-items-center rounded-full border-2",
                toneClass,
                view.tone === "ok" && "[animation:aria-pulse-ring_2s_var(--ease-out-expo)_2]",
              )}
              aria-hidden
            >
              {view.tone === "ok" ? (
                <svg viewBox="0 0 24 24" className="size-8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12.5 10 17.5 19 7" />
                </svg>
              ) : view.tone === "danger" ? (
                <svg viewBox="0 0 24 24" className="size-8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                  <path d="M7 7l10 10M17 7 7 17" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" className="size-8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                  <path d="M12 7v6M12 16.5v.5" />
                </svg>
              )}
            </span>
            <h1 className="mt-5 font-display text-2xl font-extrabold">{view.title}</h1>
            <p className="mx-auto mt-3 max-w-sm text-sm leading-8 text-[var(--fg-muted)]">{view.body}</p>
          </div>

          {(view.number || view.refId) && (
            <dl className="divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)] text-sm">
              {view.number && <Line label="شمارهٔ پرونده" value={view.number} mono />}
              {view.amount != null && <Line label="مبلغ" value={formatPrice(view.amount)} />}
              {view.refId && <Line label="کد پیگیری بانک" value={view.refId} mono />}
              {view.paidAt && <Line label="زمان پرداخت" value={formatDateTime(view.paidAt)} />}
            </dl>
          )}

          <div className="flex flex-col gap-3 p-6 sm:flex-row">
            <Link
              href={view.number ? `/track?number=${encodeURIComponent(view.number)}` : "/track"}
              className="inline-flex h-12 flex-1 items-center justify-center rounded-md bg-[var(--brand)] px-6 text-sm font-medium text-[var(--fg-on-brand)] transition-[background-color,border-color,color,box-shadow] hover:bg-[var(--brand-hover)] hover:shadow-[var(--shadow-brand)]"
            >
              {view.tone === "ok" ? "دیدن وضعیت سفارش" : "برگشت به پیگیری"}
            </Link>
            <a
              href={`tel:${settings.contact.phonesRaw[0] ?? ""}`}
              className="inline-flex h-12 flex-1 items-center justify-center rounded-md border border-[var(--border-default)] px-6 text-sm font-medium transition-colors hover:border-[var(--border-brand)] hover:text-[var(--brand-text)]"
            >
              تماس با پشتیبانی
            </a>
          </div>
        </div>
      </div>
    </Section>
  );
}

function Line({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 px-6 py-3.5">
      <dt className="text-[var(--fg-muted)]">{label}</dt>
      <dd className={cn("num font-medium", mono && "font-mono tracking-wider")} dir={mono ? "ltr" : undefined}>
        {value}
      </dd>
    </div>
  );
}
