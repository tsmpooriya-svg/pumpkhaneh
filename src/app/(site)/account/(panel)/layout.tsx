import { PageHeader } from "@/components/site/breadcrumb";
import { Section } from "@/components/site/section";
import { getCurrentCustomer } from "@/lib/customer-auth";
import { toFaDigits } from "@/lib/utils";
import { logoutCustomer } from "@/modules/account/actions";

import { AccountNav } from "./account-nav";

export const dynamic = "force-dynamic";

/**
 * قاب صفحه‌های حساب. محافظ واقعی requireCustomer در هر صفحه است — layout در
 * جابه‌جایی بین زیرصفحه‌ها دوباره اجرا نمی‌شود و نباید تنها محافظ باشد.
 */
export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  /*
    هدایت به صفحهٔ ورود کار خود صفحه‌هاست، نه layout: layout نشانی دقیق صفحه را
    نمی‌داند و همه را به /account برمی‌گرداند — کسی که لینک یک سفارش را باز
    کرده بود، پس از ورود به فهرست می‌رسید نه به همان سفارش.
  */
  const customer = await getCurrentCustomer();
  if (!customer) return children;
  const named = customer.fullName !== customer.phone;

  return (
    <>
      <PageHeader
        title={named ? `سلام، ${customer.fullName}` : "حساب کاربری"}
        description="استعلام‌ها و سفارش‌هاتون، پیش‌فاکتورها و اطلاعات تماس، همه این‌جاست."
        crumbs={[{ name: "حساب کاربری", href: "/account" }]}
      />
      <Section className="!pt-10">
        <div className="shell grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start">
          <aside className="lg:sticky lg:top-28">
            <div className="hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] p-4 lg:block">
              <p className="truncate text-sm font-semibold">{named ? customer.fullName : "مشتری پمپ خانه"}</p>
              <bdi dir="ltr" className="num mt-1 block text-right font-mono text-micro text-[var(--fg-subtle)]">
                {toFaDigits(customer.phone)}
              </bdi>
            </div>
            <AccountNav />
            <form action={logoutCustomer} className="mt-2 hidden lg:block">
              <button
                type="submit"
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-meta text-[var(--fg-muted)] transition-colors hover:bg-[var(--danger-chip)] hover:text-[var(--danger-text)]"
              >
                <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
                  <path d="M6 3H3.5v10H6M10 5l3 3-3 3M13 8H6.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                خروج از حساب
              </button>
            </form>
          </aside>
          <div className="min-w-0">{children}</div>
        </div>
      </Section>
    </>
  );
}
