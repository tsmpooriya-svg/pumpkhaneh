import Link from "next/link";

import { ProductRowActions, ProductBulkBar } from "@/components/admin/product-actions";
import { AdminPageHeader, DataTable, Panel, StatusBadge, Td, Tr } from "@/components/admin/ui";
import { Pagination } from "@/components/ui/pagination";
import { PRICE_MODE, PRODUCT_STATUS, STOCK_STATUS } from "@/lib/constants";
import { buildQuery, formatPrice, formatRelative, toFaDigits } from "@/lib/utils";
import {
  PRODUCT_GAP_FILTERS,
  PRODUCT_PHOTO_FILTERS,
  PRODUCT_SORTS,
  parseProductFilters,
  productFilterQuery,
} from "@/modules/admin/product-filters";
import { getBrandOptions, getCategoryOptions, listAdminProducts } from "@/modules/admin/queries";
import { requirePageAccess } from "@/lib/auth";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export const dynamic = "force-dynamic";

const selectClass =
  "h-10 cursor-pointer rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 text-sm outline-none focus:border-[var(--brand)]";

export default async function AdminProductsPage({ searchParams }: { searchParams: SearchParams }) {
  await requirePageAccess("products");

  const filters = parseProductFilters(await searchParams);

  const [{ items, total, page, pageCount }, categories, brands] = await Promise.all([
    listAdminProducts(filters),
    getCategoryOptions(),
    getBrandOptions(),
  ]);

  const buildHref = (overrides: Record<string, string | undefined>) =>
    `/admin/products${buildQuery({ ...productFilterQuery(filters), ...overrides })}`;

  const exportHref = `/admin/products/export${buildQuery(productFilterQuery(filters))}`;
  // ترتیب فیلتر نیست: «۲۳۳۸ محصول با این فیلترها» برای فهرست کامل مرتب‌شده گمراه‌کننده است
  const filtered = Object.entries(productFilterQuery(filters)).some(([key, value]) => key !== "sort" && Boolean(value));

  return (
    <>
      <AdminPageHeader
        title="محصولات"
        description={
          filtered
            ? `${toFaDigits(total)} محصول با این فیلترها پیدا شد.`
            : `${toFaDigits(total)} محصول در کاتالوگ ثبت شده است.`
        }
        actions={
          <>
            <a
              href={exportHref}
              download
              className="flex h-10 items-center gap-2 rounded-md border border-[var(--border-subtle)] px-4 text-sm transition-colors hover:border-[var(--border-brand)] hover:text-[var(--brand)]"
            >
              <svg
                viewBox="0 0 16 16"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                aria-hidden
              >
                <path d="M8 2.5v8M4.5 7 8 10.5 11.5 7M3 13.5h10" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              خروجی اکسل
            </a>
            <Link
              href="/admin/products/new"
              className="flex h-10 items-center gap-2 rounded-md bg-[var(--brand)] px-4 text-sm font-medium text-[var(--fg-on-brand)] transition-colors hover:bg-[var(--brand-hover)]"
            >
              <svg
                viewBox="0 0 16 16"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden
              >
                <path d="M8 3.5v9M3.5 8h9" strokeLinecap="round" />
              </svg>
              محصول جدید
            </Link>
          </>
        }
      />

      <form action="/admin/products" className="mb-4 flex flex-wrap gap-2">
        <input
          type="search"
          name="q"
          defaultValue={filters.q}
          placeholder="جستجوی نام، کد کالا یا مدل…"
          className="h-10 min-w-56 flex-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 text-sm outline-none focus:border-[var(--brand)]"
        />
        <select name="status" defaultValue={filters.status ?? ""} aria-label="وضعیت انتشار" className={selectClass}>
          <option value="">همه وضعیت‌ها</option>
          {Object.entries(PRODUCT_STATUS).map(([key, entry]) => (
            <option key={key} value={key}>
              {entry.label}
            </option>
          ))}
        </select>
        <select
          name="categoryId"
          defaultValue={filters.categoryId ?? ""}
          aria-label="دسته‌بندی"
          className={selectClass}
        >
          <option value="">همه دسته‌بندی‌ها</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.depth > 0 ? `— ${category.name}` : category.name}
            </option>
          ))}
        </select>
        <select name="brandId" defaultValue={filters.brandId ?? ""} aria-label="برند" className={selectClass}>
          <option value="">همه برندها</option>
          {brands.map((brand) => (
            <option key={brand.id} value={brand.id}>
              {brand.name} ({toFaDigits(brand.productCount)})
            </option>
          ))}
        </select>
        <select name="stock" defaultValue={filters.stock ?? ""} aria-label="موجودی" className={selectClass}>
          <option value="">همه موجودی‌ها</option>
          {Object.entries(STOCK_STATUS).map(([key, entry]) => (
            <option key={key} value={key}>
              {entry.label}
            </option>
          ))}
        </select>
        <select name="priceMode" defaultValue={filters.priceMode ?? ""} aria-label="نمایش قیمت" className={selectClass}>
          <option value="">همه حالت‌های قیمت</option>
          {Object.entries(PRICE_MODE).map(([key, entry]) => (
            <option key={key} value={key}>
              {entry.label}
            </option>
          ))}
        </select>
        <select name="photo" defaultValue={filters.photo ?? ""} aria-label="عکس" className={selectClass}>
          <option value="">با عکس و بی‌عکس</option>
          {Object.entries(PRODUCT_PHOTO_FILTERS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
        <select name="gap" defaultValue={filters.gap ?? ""} aria-label="کمبود اطلاعات" className={selectClass}>
          <option value="">همه (کامل و ناقص)</option>
          {Object.entries(PRODUCT_GAP_FILTERS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
        <select name="sort" defaultValue={filters.sort ?? "updated"} aria-label="ترتیب" className={selectClass}>
          {Object.entries(PRODUCT_SORTS).map(([key, label]) => (
            <option key={key} value={key}>
              ترتیب: {label}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="h-10 shrink-0 rounded-md bg-[var(--brand)] px-5 text-sm font-medium text-[var(--fg-on-brand)] transition-colors hover:bg-[var(--brand-hover)]"
        >
          اعمال
        </button>
      </form>

      <ProductBulkBar productIds={items.map((p) => p.id)}>
        <Panel padded={false}>
          <DataTable
            head={["", "محصول", "دسته / برند", "قیمت", "موجودی", "وضعیت", "آمار", ""]}
            empty={items.length === 0}
          >
            {items.map((product) => (
              <Tr key={product.id}>
                <Td className="w-10">
                  <input
                    type="checkbox"
                    name="bulk"
                    value={product.id}
                    aria-label={`انتخاب ${product.name}`}
                    className="size-4 accent-[var(--brand)]"
                  />
                </Td>

                <Td>
                  <div className="flex items-center gap-3">
                    {product.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={product.imageUrl}
                        alt=""
                        className="size-11 shrink-0 rounded-md border border-[var(--border-hairline)] object-cover"
                      />
                    ) : (
                      <span className="size-11 shrink-0 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-inset)]" />
                    )}
                    <div className="min-w-0">
                      <Link
                        href={`/admin/products/${product.id}`}
                        className="block max-w-[18rem] truncate font-medium transition-colors hover:text-[var(--brand)]"
                      >
                        {product.name}
                      </Link>
                      <span className="mt-0.5 block font-mono text-micro text-[var(--fg-subtle)]" dir="ltr">
                        {product.sku ?? product.slug}
                      </span>
                    </div>
                  </div>
                </Td>

                <Td className="text-xs">
                  <span className="block">{product.categoryName}</span>
                  <span className="mt-0.5 block text-micro text-[var(--fg-subtle)]">{product.brandName ?? "—"}</span>
                </Td>

                <Td className="whitespace-nowrap text-xs">
                  {product.priceMode === "PUBLIC" && product.price ? (
                    formatPrice(product.price, { withUnit: false })
                  ) : (
                    <span className="text-[var(--fg-subtle)]">{PRICE_MODE[product.priceMode].label}</span>
                  )}
                </Td>

                <Td>
                  <StatusBadge map={STOCK_STATUS} value={product.stockStatus} />
                </Td>

                <Td>
                  <StatusBadge map={PRODUCT_STATUS} value={product.status} />
                  {product.isFeatured && <span className="mt-1 block text-micro text-[var(--signal-text)]">شاخص</span>}
                </Td>

                <Td className="whitespace-nowrap font-mono text-micro text-[var(--fg-subtle)]">
                  <span className="block">{toFaDigits(product.viewCount)} بازدید</span>
                  <span className="block">{toFaDigits(product.orderCount)} سفارش</span>
                  <span className="mt-1 block">{formatRelative(product.updatedAt)}</span>
                </Td>

                <Td className="w-24">
                  <ProductRowActions productId={product.id} slug={product.slug} name={product.name} />
                </Td>
              </Tr>
            ))}
          </DataTable>
        </Panel>
      </ProductBulkBar>

      <Pagination page={page} pageCount={pageCount} buildHref={(n) => buildHref({ page: String(n) })} />
    </>
  );
}
