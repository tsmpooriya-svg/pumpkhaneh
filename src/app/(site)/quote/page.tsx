import type { Metadata } from "next";

import { PageHeader } from "@/components/site/breadcrumb";
import { pageMetadata } from "@/lib/seo";

import { QuoteClient } from "./quote-client";

export const metadata: Metadata = pageMetadata({
  title: "ثبت درخواست استعلام قیمت",
  description: "اقلامی که انتخاب کردید رو یه نگاه بندازید و درخواست استعلام قیمت رو ثبت کنید.",
  path: "/quote",
  noIndex: true,
});

export default function QuotePage() {
  return (
    <>
      <PageHeader
        title="درخواست استعلام قیمت"
        description="اقلام سبد رو یه نگاه بندازید، اطلاعات تماس رو وارد کنید و درخواست رو ثبت کنید. فعلاً هیچ پولی پرداخت نمی‌کنید."
        crumbs={[{ name: "استعلام قیمت", href: "/quote" }]}
      />
      <div className="shell py-10">
        <QuoteClient />
      </div>
    </>
  );
}
