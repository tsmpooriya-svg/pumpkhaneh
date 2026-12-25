import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { after } from "next/server";

import { Reveal } from "@/components/motion/reveal";
import { Breadcrumb } from "@/components/site/breadcrumb";
import { ProductCard } from "@/components/site/product-card";
import { ProductDetail } from "@/components/site/product-detail";
import { ProductHoverShowcase } from "@/components/site/product-hover-showcase";
import { SectionHeading } from "@/components/site/section";
import { AmbientBackdrop } from "@/components/ui/ambient-backdrop";
import { JsonLd, pageMetadata, productJsonLd } from "@/lib/seo";
import { productSummary, productTitle } from "@/modules/catalog/summary";
import { cn, decodeRouteParam } from "@/lib/utils";
import {
  getAllProductSlugs,
  getCategoryPath,
  getProductBySlug,
  getRelatedProducts,
  incrementProductView,
} from "@/modules/catalog/queries";

type Params = Promise<{ slug: string }>;

/** صفحات محصول در زمان build ساخته و هر ۳۰ دقیقه تازه‌سازی می‌شوند */
export const revalidate = 1800;

export async function generateStaticParams() {
  try {
    const slugs = await getAllProductSlugs();
    return slugs.map((row) => ({ slug: row.slug }));
  } catch (error) {
    console.error("[products] generateStaticParams ناموفق بود:", error);
    return [];
  }
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug: rawSlug } = await params;
  const slug = decodeRouteParam(rawSlug);
  const data = await getProductBySlug(slug);
  if (!data) return pageMetadata({ title: "محصول یافت نشد", path: `/products/${slug}`, noIndex: true });

  const { product, category, brand, images, specs } = data;
  return pageMetadata({
    title: productTitle(product),
    /*
      اگر این خالی بماند، pageMetadata توضیح خودِ سایت را می‌گذارد و محصول
      توضیحی می‌گیرد که ۳۷۷ محصول دیگر هم دارند. productSummary اول متن
      نوشته‌شده را برمی‌دارد و اگر نبود از داده‌های همان ردیف جمله می‌سازد.
    */
    description: productSummary({ product, category, brand, specs }) ?? undefined,
    path: `/products/${product.slug}`,
    image: images[0]?.url ?? null,
    imageSize: images[0] ?? null,
  });
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug: rawSlug } = await params;
  const slug = decodeRouteParam(rawSlug);
  const data = await getProductBySlug(slug);
  if (!data) notFound();

  const { product, category, brand, images, specs, specGroups } = data;

  const [related, categoryPath] = await Promise.all([
    getRelatedProducts(product.id, product.categoryId, category.parentId, product.brandId, 6),
    getCategoryPath(category.slug),
  ]);

  // شمارنده بازدید پس از ارسال پاسخ اجرا می‌شود تا رندر صفحه را کند نکند
  after(() => incrementProductView(product.id));

  return (
    <>
      <JsonLd
        data={productJsonLd({
          name: product.name,
          slug: product.slug,
          description: productSummary({ product, category, brand, specs }),
          sku: product.sku,
          model: product.model,
          brandName: brand?.name ?? null,
          categoryName: category.name,
          image: images[0]?.url ?? null,
          images: images.map((image) => image.url),
          specs: specs.map((spec) => ({ label: spec.label, value: spec.value, unit: spec.unit })),
          price: product.price,
          priceMode: product.priceMode,
          stockStatus: product.stockStatus,
        })}
      />

      {/* بالای صفحهٔ محصول: همان پس‌زمینهٔ مسی هیرو، رو به پایین محو می‌شه */}
      <div className="relative isolate overflow-clip">
        <AmbientBackdrop
          contained
          intensity={0.75}
          className="[mask-image:linear-gradient(to_bottom,#000,transparent_65%)]"
        />
        <div className="border-b border-[var(--border-hairline)] bg-[color-mix(in_oklab,var(--bg-elev-1)_50%,transparent)]">
          <div className="shell">
            <Breadcrumb
              items={[
                { name: "محصولات", href: "/products" },
                ...categoryPath.map((c) => ({ name: c.name, href: `/products?category=${c.slug}` })),
                { name: product.name, href: `/products/${product.slug}` },
              ]}
            />
          </div>
        </div>

        <div className="shell py-10">
          <ProductDetail
            product={{
              id: product.id,
              name: product.name,
              slug: product.slug,
              sku: product.sku,
              model: product.model,
              shortDescription: product.shortDescription,
              description: product.description,
              priceMode: product.priceMode,
              price: product.price,
              comparePrice: product.comparePrice,
              priceConditionText: product.priceConditionText,
              isPromotional: product.isPromotional,
              unit: product.unit,
              stockStatus: product.stockStatus,
              leadTimeDays: product.leadTimeDays,
              minOrderQty: product.minOrderQty,
              warrantyMonths: product.warrantyMonths,
              tags: product.tags,
            }}
            category={{ name: category.name, slug: category.slug }}
            brand={brand ? { name: brand.name, slug: brand.slug, latinName: brand.latinName } : null}
            images={images.map((image) => ({
              id: image.id,
              url: image.url,
              alt: image.alt,
              backdrop: image.backdrop,
            }))}
            specGroups={specGroups.map((group) => ({
              name: group.name,
              items: group.items.map((item) => ({
                id: item.id,
                label: item.label,
                value: item.value,
                unit: item.unit,
                isKey: item.isKey,
              })),
            }))}
          />
        </div>
      </div>

      {related.length > 0 && (
        <section className="border-t border-[var(--border-hairline)] bg-[var(--bg-elev-1)] py-16">
          <div className="shell">
            <SectionHeading
              eyebrow="گزینه‌های مشابه"
              title="محصولات مرتبط"
              action={{ label: `همه ${category.name}`, href: `/products?category=${category.slug}` }}
            />
            {/* دسکتاپ: ویترین اشاره‌ای؛ گوشی و تبلت: همان کارت‌ها */}
            {related.length >= 3 && <ProductHoverShowcase products={related} className="hidden lg:block" />}
            <div className={cn("grid grid-cols-2 gap-3 sm:gap-4", related.length >= 3 ? "lg:hidden" : "lg:grid-cols-4")}>
              {related.slice(0, 4).map((item, index) => (
                <Reveal key={item.id} delay={index * 70}>
                  <ProductCard product={item} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
