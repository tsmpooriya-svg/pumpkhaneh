import { ButtonLink } from "@/components/ui/button";

export function EmptyOrders() {
  return (
    <div className="flex flex-col items-center py-8 text-center">
      <p className="text-sm text-[var(--fg-secondary)]">هنوز استعلام یا سفارشی با این شماره ثبت نشده.</p>
      <p className="mt-1.5 text-meta text-[var(--fg-muted)]">قطعه رو پیدا کنید و «استعلام قیمت» بزنید؛ این‌جا پیگیریش می‌کنید.</p>
      <ButtonLink href="/products" className="mt-5">
        رفتن به محصولات
      </ButtonLink>
    </div>
  );
}
