import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthPanel, AuthStrip } from "@/components/account/auth-panel";
import { googleConfigured, readPendingGoogle } from "@/modules/account/google";
import { otpAvailable } from "@/modules/account/otp";
import { getCurrentCustomer, safeNext } from "@/modules/account/session";

import { LoginClient } from "./login-client";

export const metadata: Metadata = {
  title: "ورود به حساب",
  robots: { index: false, follow: false },
};

const GOOGLE_NOTICE: Record<string, string> = {
  failed: "ورود با گوگل کامل نشد. یه بار دیگه امتحان کنید.",
  off: "ورود با گوگل هنوز روشن نشده. با شماره موبایل وارد بشید.",
  blocked: "این حساب بسته شده. لطفاً با ما تماس بگیرید.",
};

export default async function AccountLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; google?: string }>;
}) {
  const params = await searchParams;
  const next = safeNext(params.next);
  if (await getCurrentCustomer()) redirect(next);

  const pending = params.google === "link" ? await readPendingGoogle() : null;

  return (
    <section className="shell py-10 lg:py-14">
      {/* چیدمان دوستونی از 21st.dev «Auth Section 1»: فرم یک طرف، پنل گرادیانی طرف دیگر */}
      <div className="login-enter grid min-h-[36rem] overflow-hidden rounded-2xl border border-[var(--border-subtle)] shadow-[var(--shadow-lg)] lg:grid-cols-2">
        <AuthStrip />
        <div className="glass flex items-center justify-center px-5 py-10 sm:px-10">
          <div className="w-full max-w-[25rem]">
        <LoginClient
          next={next}
          otpEnabled={otpAvailable()}
          googleEnabled={googleConfigured()}
          googleEmail={pending?.email ?? (pending ? "" : null)}
          notice={params.google ? GOOGLE_NOTICE[params.google] : undefined}
        />
          </div>
        </div>
        <AuthPanel />
      </div>
    </section>
  );
}
