import Link from "next/link";

import { AdminPageHeader, DataTable, EmptyState, Panel, StatCard, Td, Tr } from "@/components/admin/ui";
import { requirePageAccess } from "@/lib/auth";
import { buildQuery, toFaDigits } from "@/lib/utils";
import { getCatalogHealth } from "@/modules/admin/queries";

export const dynamic = "force-dynamic";

/** درصد کامل‌بودن؛ برای صفر محصول خط تیره */
function percent(part: number, whole: number): number | null {
  return whole > 0 ? Math.round((part / whole) * 100) : null;
}

/** لینک فهرست محصولات منتشرشده با فیلترهای کمبود */
function productsHref(filters: Record<string, string | undefined>) {
  return `/admin/products${buildQuery({ status: "PUBLISHED", ...filters })}`;
}

/** عدد کمبود: صفر کم‌رنگ، بقیه لینک به فهرست همان محصولات */
function GapCount({ value, href }: { value: number; href?: string }) {
  if (value === 0) return <span className="text-[var(--fg-subtle)]">۰</span>;
  if (!href) return <span className="font-medium text-[var(--warn)]">{toFaDigits(value)}</span>;
  return (
    <Link href={href} className="font-medium text-[var(--warn)] underline-offset-4 hover:underline">
      {toFaDigits(value)}
    </Link>
  );
}

function GapTag({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-md border border-[var(--border-subtle)] px-1.5 py-0.5 text-micro text-[var(--fg-muted)]">
      {children}
    </span>
  );
}

/**
 * سلامت کاتالوگ — کدام محصولات منتشرشده عکس، مشخصات فنی یا توضیح ندارند.
 *
 * مشتری‌ای که عکس یا مشخصات نمی‌بیند معمولاً به‌جای استعلام صفحه را می‌بندد؛
 * این صفحه نشان می‌دهد تکمیل کدام برند و کدام محصول پربازدید بیشترین اثر را
 * دارد، و هر عدد به همان فهرست فیلترشده در «محصولات» می‌رود.
 */
export default async function CatalogHealthPage() {
  await requirePageAccess("products");

  const { totals, byBrand, topIncomplete, repeatedDescriptions, drafts } = await getCatalogHealth();
  const completePercent = percent(totals.complete, totals.published);

  return (
    <>
      <AdminPageHeader
        title="سلامت کاتالوگ"
        description={`${toFaDigits(totals.published)} محصول منتشرشده؛ ${toFaDigits(totals.complete)} محصول عکس، مشخصات فنی و توضیح کامل دارند.${drafts > 0 ? ` ${toFaDigits(drafts)} محصول هم پیش‌نویس است.` : ""}`}
        breadcrumb={[{ label: "محصولات", href: "/admin/products" }]}
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label="محصولات کامل"
          value={completePercent === null ? "—" : `${toFaDigits(completePercent)}٪`}
          hint={`${toFaDigits(totals.complete)} از ${toFaDigits(totals.published)} منتشرشده`}
          tone={completePercent !== null && completePercent >= 80 ? "ok" : "warn"}
        />
        <StatCard
          label="بی‌عکس"
          value={totals.noPhoto}
          hint="فقط طرح جایگزین نشان داده می‌شود"
          tone={totals.noPhoto > 0 ? "danger" : "ok"}
          href={productsHref({ photo: "missing" })}
        />
        <StatCard
          label="بی‌مشخصات فنی"
          value={totals.noSpecs}
          hint="جدول مشخصات و فیلترها خالی‌اند"
          tone={totals.noSpecs > 0 ? "warn" : "ok"}
          href={productsHref({ gap: "specs" })}
        />
        <StatCard
          label="بی‌توضیحات"
          value={totals.noDescription}
          hint={totals.noBrand > 0 ? `${toFaDigits(totals.noBrand)} محصول هم برند ندارد` : "توضیح کامل خالی است"}
          tone={totals.noDescription > 0 ? "warn" : "ok"}
          href={productsHref({ gap: "description" })}
        />
        <StatCard
          label="توضیح‌های تکراری"
          value={totals.repeatedDescription}
          hint="متن مشترک بین حداقل پنج محصول"
          tone={totals.repeatedDescription > 0 ? "warn" : "ok"}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <Panel title="به تفکیک برند" padded={false}>
          <DataTable
            head={["برند", "منتشرشده", "بی‌عکس", "بی‌مشخصات", "بی‌توضیحات", "کامل"]}
            empty={byBrand.length === 0}
          >
            {byBrand.map((row) => {
              const brandFilter = row.brandId ? { brandId: row.brandId } : { gap: "brand" };
              const done = percent(row.total - row.incomplete, row.total) ?? 0;
              return (
                <Tr key={row.brandId ?? "none"}>
                  <Td>
                    <Link
                      href={productsHref(brandFilter)}
                      className="font-medium transition-colors hover:text-[var(--brand)]"
                    >
                      {row.brandName ?? "بدون برند"}
                    </Link>
                    {row.brandActive === false && (
                      <span className="ms-2 text-micro text-[var(--fg-subtle)]">(برند غیرفعال)</span>
                    )}
                  </Td>
                  <Td className="font-mono text-xs">{toFaDigits(row.total)}</Td>
                  <Td className="font-mono text-xs">
                    <GapCount value={row.noPhoto} href={productsHref({ ...brandFilter, photo: "missing" })} />
                  </Td>
                  <Td className="font-mono text-xs">
                    <GapCount value={row.noSpecs} href={row.brandId ? productsHref({ ...brandFilter, gap: "specs" }) : undefined} />
                  </Td>
                  <Td className="font-mono text-xs">
                    <GapCount
                      value={row.noDescription}
                      href={row.brandId ? productsHref({ ...brandFilter, gap: "description" }) : undefined}
                    />
                  </Td>
                  <Td className="w-36">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--bg-inset)]">
                        <div
                          className="h-full rounded-full bg-[var(--brand)]"
                          style={{ width: `${done}%` }}
                        />
                      </div>
                      <span className="w-9 shrink-0 font-mono text-micro text-[var(--fg-subtle)]">{toFaDigits(done)}٪</span>
                    </div>
                  </Td>
                </Tr>
              );
            })}
          </DataTable>
        </Panel>

        <Panel title="پربازدیدهای ناقص — اول این‌ها را کامل کنید" padded={false}>
          {topIncomplete.length === 0 ? (
            <EmptyState title="همه کامل‌اند" description="هیچ محصول منتشرشده‌ای عکس، مشخصات یا توضیح کم ندارد." />
          ) : (
            <ul className="divide-y divide-[var(--border-hairline)]">
              {topIncomplete.map((product) => (
                <li key={product.id} className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <Link
                      href={`/admin/products/${product.id}`}
                      className="min-w-0 flex-1 truncate text-meta font-medium transition-colors hover:text-[var(--brand)]"
                    >
                      {product.name}
                    </Link>
                    <span className="shrink-0 font-mono text-micro text-[var(--fg-subtle)]">
                      {toFaDigits(product.viewCount)} بازدید · {toFaDigits(product.orderCount)} سفارش
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    {product.brandName && <span className="text-micro text-[var(--fg-subtle)]">{product.brandName}</span>}
                    {product.noPhoto && <GapTag>بی‌عکس</GapTag>}
                    {product.noSpecs && <GapTag>بی‌مشخصات</GapTag>}
                    {product.noDescription && <GapTag>بی‌توضیحات</GapTag>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="mt-4">
        <Panel
          title="توضیح‌های تکراری — برای بازنویسی محصول‌به‌محصول"
          action={<span className="text-micro text-[var(--fg-subtle)]">۵ محصول یا بیشتر با یک متن</span>}
        >
          {repeatedDescriptions.length === 0 ? (
            <EmptyState title="متن تکراری پیدا نشد" description="توضیح‌های محصولات منتشرشده به‌اندازهٔ کافی مستقل هستند." />
          ) : (
            <div className="space-y-4">
              {repeatedDescriptions.map((group) => (
                <article key={group.description ?? "empty"} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-micro font-medium text-[var(--warn)]">
                      {toFaDigits(group.productCount)} محصول با این متن
                    </span>
                    <span className="text-micro text-[var(--fg-subtle)]">نیازمند بازنویسی اختصاصی</span>
                  </div>
                  <p className="mt-2 line-clamp-3 text-meta leading-7 text-[var(--fg-secondary)]">{group.description}</p>
                  <p className="mt-2 text-micro leading-6 text-[var(--fg-subtle)]">
                    محصولات: {group.productNames.slice(0, 3).join("، ")}
                    {group.productNames.length > 3 ? " و ..." : ""}
                  </p>
                </article>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
