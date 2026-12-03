import type { Metadata } from "next";

import { PageHeader } from "@/components/site/breadcrumb";
import { Section } from "@/components/site/section";
import { pageMetadata } from "@/lib/seo";
import { getSiteSettings } from "@/modules/settings/queries";

import { TrackClient } from "./track-client";

export const metadata: Metadata = pageMetadata({
  title: "پیگیری سفارش",
  description: "وضعیت استعلام یا سفارشتون رو با شمارهٔ پرونده و شمارهٔ تماس ببینید.",
  path: "/track",
  // صفحهٔ ابزار است، نه محتوا؛ نتیجه‌اش برای هر کس متفاوت است
  noIndex: true,
});

/**
 * پیگیری سفارش — بدون حساب کاربری.
 *
 * `?number=` از صفحهٔ «درخواست ثبت شد» می‌آید تا مشتری فقط شمارهٔ تماسش را
 * بزند. شمارهٔ تماس هرگز در نشانی نمی‌نشیند.
 */
export default async function TrackPage({ searchParams }: { searchParams: Promise<{ number?: string }> }) {
  const [{ number }, settings] = await Promise.all([searchParams, getSiteSettings()]);

  return (
    <>
      <PageHeader
        title="پیگیری سفارش"
        description="شمارهٔ پرونده‌ای که بعد از ثبت درخواست دیدید و شمارهٔ تماسی که وارد کردید رو بزنید تا ببینید کارش به کجا رسیده."
        crumbs={[{ name: "پیگیری سفارش", href: "/track" }]}
      />
      <Section className="!pt-10">
        <div className="shell">
          <TrackClient
            initialNumber={typeof number === "string" ? number.slice(0, 32) : ""}
            phone={settings.contact.phones[0] ?? ""}
            phoneRaw={settings.contact.phonesRaw[0] ?? ""}
          />
        </div>
      </Section>
    </>
  );
}
