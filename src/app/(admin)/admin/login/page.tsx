import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { AmbientBackdrop } from "@/components/ui/ambient-backdrop";
import { siteConfig } from "@/config/site";
import { getCurrentUser } from "@/lib/auth";
import { LOGIN_ANIM_COOKIE } from "@/modules/auth/constants";

import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "ورود به پنل مدیریت",
  robots: { index: false, follow: false },
};

export default async function LoginPage() {
  const user = await getCurrentUser();
  // درست بعد از ورود موفق، فرم خودش با انیمیشن به پنل می‌رود
  const justSignedIn = (await cookies()).has(LOGIN_ANIM_COOKIE);
  if (user && !justSignedIn) redirect("/admin");

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center px-5 py-12">
      <AmbientBackdrop />

      <div className="login-enter w-full max-w-[25rem]">
        <LoginForm />

        <p className="mt-6 text-center text-micro leading-6 text-[var(--fg-subtle)]">
          این بخش فقط برای کارکنان {siteConfig.name} است. همهٔ ورودها ثبت می‌شود.
        </p>
      </div>

      <p dir="ltr" className="absolute bottom-5 font-mono text-label tracking-[0.3em] text-[var(--fg-subtle)]">
        {siteConfig.latinName.toUpperCase()} · ADMIN
      </p>
    </div>
  );
}
