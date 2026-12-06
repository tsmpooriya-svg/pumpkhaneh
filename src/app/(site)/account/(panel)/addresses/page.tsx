import { EditAddress, NewAddress } from "@/components/account/address-form";
import { Badge } from "@/components/ui/badge";
import { toFaDigits } from "@/lib/utils";
import { deleteAddress, makeDefaultAddress } from "@/modules/account/actions";
import { listAddresses } from "@/modules/account/queries";
import { requireCustomerPage } from "@/modules/account/session";

export default async function AccountAddressesPage() {
  const customer = await requireCustomerPage("/account/addresses");
  const addresses = await listAddresses(customer.id);
  const defaults = { recipientName: customer.fullName, recipientPhone: customer.phone };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">آدرس‌ها</h1>
          <p className="mt-1.5 text-meta text-[var(--fg-muted)]">آدرس مغازه یا کارگاه رو یه بار بنویسید، برای ارسال‌های بعدی می‌مونه.</p>
        </div>
      </header>

      <NewAddress defaults={defaults} disabled={addresses.length >= 10} />

      {addresses.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-8 text-center text-sm text-[var(--fg-muted)]">
          هنوز آدرسی ذخیره نکردید.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {addresses.map((a) => (
            <article key={a.id} className="glass rounded-2xl border border-[var(--border-subtle)] p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-base font-bold">{a.label}</h2>
                {a.isDefault && <Badge size="sm" tone="brand">آدرس اصلی</Badge>}
              </div>
              <p className="mt-3 text-sm leading-7 text-[var(--fg-secondary)]">
                {a.province}، {a.city}، {a.address}
              </p>
              <p className="num mt-2 text-meta text-[var(--fg-muted)]">
                {a.recipientName} · <span dir="ltr">{toFaDigits(a.recipientPhone)}</span>
                {a.postalCode && <> · کد پستی {toFaDigits(a.postalCode)}</>}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-4">
                <EditAddress address={a} defaults={defaults} />
                {!a.isDefault && (
                  <form action={makeDefaultAddress}>
                    <input type="hidden" name="id" value={a.id} />
                    <button type="submit" className="text-meta font-medium text-[var(--fg-secondary)] hover:text-[var(--brand)]">آدرس اصلی بشه</button>
                  </form>
                )}
                <form action={deleteAddress} className="ms-auto">
                  <input type="hidden" name="id" value={a.id} />
                  <button type="submit" className="text-meta font-medium text-[var(--fg-muted)] hover:text-[var(--danger-text)]">حذف</button>
                </form>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
