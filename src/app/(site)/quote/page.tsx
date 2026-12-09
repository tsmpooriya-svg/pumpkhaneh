import type { Metadata } from "next";

import { PageHeader } from "@/components/site/breadcrumb";
import { pageMetadata } from "@/lib/seo";

import { QuoteClient } from "./quote-client";

export const metadata: Metadata = pageMetadata({
  title: "ثبت سفارش",
  description: "محصولاتی که انتخاب کردید رو یه نگاه بندازید و سفارش رو ثبت کنید.",
  path: "/quote",
  noIndex: true,
});

export default function QuotePage() {
  return (
    <>
      <PageHeader
        title="ثبت سفارش"
        description="محصولات سبد رو یه نگاه بندازید، اطلاعات تماس رو وارد کنید و درخواست رو ثبت کنید. فعلاً هیچ پولی پرداخت نمی‌کنید."
        crumbs={[{ name: "ثبت سفارش", href: "/quote" }]}
      />
      <div className="shell py-10">
        <QuoteClient />
      </div>
    </>
  );
}
