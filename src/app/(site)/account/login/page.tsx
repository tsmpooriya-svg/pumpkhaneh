import type { Metadata } from "next";
import { redirect } from "next/navigation";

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
    <section className="shell flex min-h-[78dvh] items-center justify-center py-16">
      <div className="login-enter w-full max-w-[27rem]">
        <LoginClient
          next={next}
          otpEnabled={otpAvailable()}
          googleEnabled={googleConfigured()}
          googleEmail={pending?.email ?? (pending ? "" : null)}
          notice={params.google ? GOOGLE_NOTICE[params.google] : undefined}
        />
      </div>
    </section>
  );
}
