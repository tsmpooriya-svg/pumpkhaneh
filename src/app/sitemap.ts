import type { MetadataRoute } from "next";

import { siteConfig } from "@/config/site";
import { solutions } from "@/config/solutions";
import { getAllProductSlugs, getBrands, getCategoryTree, getProductSitemapImages } from "@/modules/catalog/queries";
import { getAllPostSlugs, getProjects } from "@/modules/content/queries";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteConfig.url.replace(/\/$/, "");

  const [products, productImages, posts, brands, categories, projects] = await Promise.all([
    getAllProductSlugs(),
    getProductSitemapImages(),
    getAllPostSlugs(),
    getBrands(),
    getCategoryTree(),
    getProjects(),
  ]);

  /*
    پروژه‌ها صفحهٔ مستقل ندارند و فقط لنگر روی همان یک صفحه‌اند.

    تا امروز هر پروژه یک ردیف `‎/projects#slug` در sitemap می‌گرفت. موتورهای
    جست‌وجو قطعهٔ بعد از `#` را نادیده می‌گیرند، پس آن ردیف‌ها همگی به یک نشانی
    تبدیل می‌شدند: چند نسخهٔ تکراری از `‎/projects`. تازگی‌شان اما واقعی است، و
    جایش روی خودِ آن صفحه است.
  */
  const projectsUpdatedAt = projects.reduce<Date | undefined>((latest, project) => {
    const updated = project.updatedAt ?? undefined;
    if (!updated) return latest;
    return !latest || updated > latest ? updated : latest;
  }, undefined);

  /*
    sitemap تصویری: عکس واقعی هر محصول کنار نشانی صفحه‌اش.

    خریدار پمپ زیاد با کد مدل در «تصاویر گوگل» می‌گردد تا مطمئن شود همان
    پمپی است که روی دستگاهش دارد. بی این فهرست، گوگل عکس را فقط وقتی پیدا
    می‌کند که خودش صفحه را رندر کند. نشانی مطلق لازم است؛ نشانیِ از پیش
    مطلق (CDN) دست نمی‌خورد.
  */
  const toAbsolute = (url: string) => (/^https?:\/\//.test(url) ? url : encodeURI(`${base}${url.startsWith("/") ? url : `/${url}`}`));

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/products`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/solutions`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/brands`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/services`, changeFrequency: "monthly", priority: 0.8 },
    {
      url: `${base}/projects`,
      lastModified: projectsUpdatedAt,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    { url: `${base}/news`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/about`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/contact`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/terms`, changeFrequency: "yearly", priority: 0.3 },
  ];

  return [
    ...staticRoutes,
    ...solutions.map((solution) => ({
      url: encodeURI(`${base}/solutions/${solution.slug}`),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...categories.flatMap((category) => [
      { url: encodeURI(`${base}/products?category=${category.slug}`), changeFrequency: "weekly" as const, priority: 0.8 },
      ...category.children.map((child) => ({
        url: encodeURI(`${base}/products?category=${child.slug}`),
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
    ]),
    ...products.map((product) => ({
      url: encodeURI(`${base}/products/${product.slug}`),
      lastModified: product.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
      images: productImages.get(product.id)?.map(toAbsolute),
    })),
    /*
      برندِ بی‌محصول در sitemap نمی‌آید.

      صفحه‌اش سر جایش می‌ماند و ۴۰۴ نمی‌شود — نشانی موجود را خراب نمی‌کنیم و
      حالت خالیِ درستی هم دارد. ولی صفحه‌ای که هیچ محصولی ندارد چیزی برای
      رتبه‌گرفتن ندارد، و فرستادنش به گوگل فقط بودجهٔ خزش را خرج می‌کند.
      به‌محض اینکه محصولی به برند اضافه شود، خودش برمی‌گردد.
    */
    ...brands
      .filter((brand) => brand.productCount > 0)
      .map((brand) => ({
        url: encodeURI(`${base}/brands/${brand.slug}`),
        lastModified: brand.updatedAt,
        changeFrequency: "monthly" as const,
        priority: 0.6,
      })),
    ...posts.map((post) => ({
      url: encodeURI(`${base}/news/${post.slug}`),
      lastModified: post.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
