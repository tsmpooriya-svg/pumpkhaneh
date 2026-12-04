import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { Section } from "@/components/site/section";
import { getCurrentCustomer, safeNext } from "@/lib/customer-auth";
import { pageMetadata } from "@/lib/seo";

import { LoginClient } from "./login-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({
  title: "ورود به حساب",
  description: "با شمارهٔ موبایل وارد بشید و همهٔ استعلام‌ها و سفارش‌هاتون رو یه‌جا ببینید.",
  path: "/account/login",
  noIndex: true,
});

export default async function AccountLoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const target = safeNext(next);
  if (await getCurrentCustomer()) redirect(target);

  return (
    <Section className="!py-12 sm:!py-20">
      <div className="shell">
        <LoginClient next={target} />
      </div>
    </Section>
  );
}
