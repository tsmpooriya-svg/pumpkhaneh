import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { requireCustomer } from "@/lib/customer-auth";
import { pageMetadata } from "@/lib/seo";
import { buildTrackedOrder, findOrderForCustomer } from "@/modules/orders/lookup";

import { OrderResult } from "../../../../track/track-client";

export const metadata: Metadata = pageMetadata({ title: "جزئیات سفارش", path: "/account", noIndex: true });

export default async function AccountOrderPage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const decoded = decodeURIComponent(number);
  const customer = await requireCustomer(`/account/orders/${encodeURIComponent(decoded)}`);

  // فقط پرونده‌ای که با شمارهٔ همین مشتری ثبت شده؛ پروندهٔ دیگران ۴۰۴ است، نه «دسترسی ندارید»
  const order = await findOrderForCustomer(decoded, customer.phone);
  if (!order) notFound();

  const tracked = await buildTrackedOrder(order);

  return (
    <div className="space-y-4">
      <Link href="/account" className="inline-flex items-center gap-2 text-meta text-[var(--fg-muted)] hover:text-[var(--brand-text)]">
        <span aria-hidden>→</span> همهٔ سفارش‌ها
      </Link>
      <OrderResult order={tracked} number={order.number} phone={customer.phone} />
    </div>
  );
}
