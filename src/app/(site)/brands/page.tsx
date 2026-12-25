import type { Metadata } from "next";
import Link from "next/link";

import { Reveal } from "@/components/motion/reveal";
import { PageHeader } from "@/components/site/breadcrumb";
import { pageMetadata } from "@/lib/seo";
import { toFaDigits } from "@/lib/utils";
import { getBrands } from "@/modules/catalog/queries";

export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({
  title: "برندها",
  description:
    "برندهای ایرانی و خارجی که قطعه‌هاشون رو داریم؛ از گراندفوس و ابارا تا پمپیران و سمنان انرژی.",
  path: "/brands",
});

export default async function BrandsPage() {
  const brands = await getBrands();

  return (
    <>
      <PageHeader
        title="برندها"
        description="برند مورد نظرتون رو انتخاب کنید تا محصولاتش رو ببینید."
        crumbs={[{ name: "برندها", href: "/brands" }]}
      />

      <div className="shell py-8 sm:py-12">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {brands.map((brand, index) => (
            <Reveal key={brand.id} delay={index * 60}>
              <Link
                href={`/brands/${brand.slug}`}
                className="brackets group flex h-full flex-col rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] p-4 transition-all duration-500 [transition-timing-function:var(--ease-out-expo)] hover:-translate-y-1 hover:border-[var(--border-brand)] hover:shadow-[var(--shadow-lg)] sm:p-6"
              >
                <div className="mb-4 flex items-start justify-between gap-3 max-sm:flex-col max-sm:gap-2">
                  <div className="min-w-0">
                    <h2 className="font-display text-base font-bold sm:text-lg transition-colors group-hover:text-[var(--brand)]">
                      {brand.name}
                    </h2>
                    {brand.latinName && (
                      <p className="mt-1 break-words font-mono text-xs tracking-[0.08em] sm:mt-1.5 sm:text-micro sm:tracking-[0.16em] text-[var(--fg-subtle)]">
                        {brand.latinName.toUpperCase()}
                      </p>
                    )}
                  </div>
                  {brand.country && (
                    <span className="shrink-0 rounded-full border border-[var(--border-hairline)] px-2.5 py-1 text-micro text-[var(--fg-muted)]">
                      {brand.country}
                    </span>
                  )}
                </div>

                {brand.description && (
                  <div className="max-sm:hidden">
                    <p className="clamp-3 text-meta leading-7 text-[var(--fg-muted)]">{brand.description}</p>
                  </div>
                )}

                <div className="mt-auto flex items-center justify-between border-t border-[var(--border-hairline)] pt-3 sm:pt-4">
                  <span className="font-mono text-micro text-[var(--fg-subtle)]">
                    {toFaDigits(brand.productCount)} کالا
                  </span>
                  <span className="flex items-center gap-1.5 text-xs font-medium text-[var(--brand)] transition-all duration-300 group-hover:gap-3">
                    <span className="max-sm:sr-only">مشاهده محصولات</span>
                    <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                      <path d="M10 3 5 8l5 5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </>
  );
}
