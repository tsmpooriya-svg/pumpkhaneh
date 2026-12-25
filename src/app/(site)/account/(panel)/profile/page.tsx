import { PasswordForm, ProfileForm } from "@/components/account/profile-forms";
import { Button } from "@/components/ui/button";
import { logoutOtherDevices, unlinkGoogle } from "@/modules/account/actions";
import { googleConfigured } from "@/modules/account/google";
import { requireCustomerPage, safeNext } from "@/modules/account/session";

const GOOGLE_NOTICE: Record<string, string> = {
  linked: "حساب گوگل وصل شد. از این به بعد با یه کلیک وارد می‌شید.",
  taken: "این حساب گوگل قبلاً به یه شمارهٔ دیگه وصل شده.",
};

export default async function AccountProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ welcome?: string; next?: string; google?: string }>;
}) {
  const customer = await requireCustomerPage("/account/profile");
  const params = await searchParams;
  const welcome = params.welcome === "1";
  const next = welcome && params.next ? safeNext(params.next) : undefined;

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-2xl font-bold">{welcome ? "خوش اومدید!" : "مشخصات و رمز"}</h1>
        <p className="mt-1.5 text-meta leading-7 text-[var(--fg-muted)]">
          {welcome
            ? "حسابتون ساخته شد. لطفاً اسمتون رو وارد کنید."
            : "این اطلاعات توی فرم سفارش خودکار پر می‌شه."}
        </p>
      </header>

      {params.google && GOOGLE_NOTICE[params.google] && (
        <p className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] px-4 py-3 text-meta" role="status">
          {GOOGLE_NOTICE[params.google]}
        </p>
      )}

      <Panel title="اطلاعات شما">
        <ProfileForm
          next={next}
          defaults={{
            fullName: customer.fullName,
            email: customer.email ?? "",
            companyName: customer.companyName ?? "",
            city: customer.city ?? "",
          }}
        />
      </Panel>

      <Panel
        id="password"
        title="رمز عبور"
        description={
          customer.hasPassword
            ? "با شماره یا ایمیل و همین رمز وارد حسابتون می‌شید. از اینجا می‌تونید عوضش کنید."
            : "اگه رمز بذارید، می‌تونید بدون کد تأیید هم وارد حسابتون بشید."
        }
      >
        <PasswordForm hasPassword={customer.hasPassword} />
      </Panel>

      <div className="grid gap-5 md:grid-cols-2">
        {googleConfigured() && (
          <Panel
            title="حساب گوگل"
            description={customer.googleEmail ? `وصل به ${customer.googleEmail}` : "وصل کنید تا با یه کلیک وارد بشید."}
          >
            {customer.hasGoogle ? (
              <form action={unlinkGoogle}>
                <Button type="submit" variant="outline" size="sm">جدا کردن گوگل</Button>
              </form>
            ) : (
              <a
                href="/api/account/google?next=/account/profile"
                className="press inline-flex h-9 items-center rounded-md border border-[var(--border-default)] px-3.5 text-meta font-medium hover:border-[var(--border-brand)] hover:text-[var(--brand)]"
              >
                وصل کردن گوگل
              </a>
            )}
          </Panel>
        )}
        <Panel id="devices" title="دستگاه‌های دیگه" description="اگه با دستگاه دیگه‌ای وارد حسابتون شدید، از اینجا می‌تونید ازش خارج بشید.">
          <form action={logoutOtherDevices}>
            <Button type="submit" variant="outline" size="sm">خروج از بقیهٔ دستگاه‌ها</Button>
          </form>
        </Panel>
      </div>
    </div>
  );
}

function Panel({ id, title, description, children }: { id?: string; title: string; description?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="glass scroll-mt-28 rounded-2xl border border-[var(--border-subtle)] p-5 sm:p-6">
      <h2 className="font-display text-base font-bold">{title}</h2>
      {description && <p className="mt-1 text-meta leading-7 text-[var(--fg-muted)]">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}
