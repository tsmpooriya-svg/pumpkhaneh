import type { Metadata } from "next";

import { siteConfig } from "@/config/site";
import { pal } from "@/lib/palette";
import { absoluteUrl, stripHtml, truncate } from "@/lib/utils";

/**
 * متادیتای پایه.
 *
 * `settings` اختیاری است: اگر داده شود (از layout ریشه، خوانده‌شده از
 * پایگاه داده) نام سایت، شعار و توضیحات از تنظیمات مدیر می‌آید؛ اگر نه،
 * پیش‌فرض‌های config استفاده می‌شود. همان الگوی «پایگاه داده روی پیش‌فرض».
 */
export function buildBaseMetadata(settings?: {
  name: string;
  tagline: string;
  seo: { metaTitle: string; metaDescription: string };
}): Metadata {
  const name = settings?.name ?? siteConfig.name;
  const title = settings?.seo.metaTitle ?? `${siteConfig.name} | ${siteConfig.tagline}`;
  const description = settings?.seo.metaDescription ?? siteConfig.description;

  return {
    ...baseMetadata,
    verification: siteVerification(),
    title: { default: title, template: `%s | ${name}` },
    description,
    applicationName: name,
    openGraph: { ...baseMetadata.openGraph, siteName: name, title, description },
    twitter: { ...baseMetadata.twitter, title, description },
  };
}

/**
 * کد تأیید مالکیت دامنه در Google Search Console و Bing Webmaster Tools.
 *
 * بی این، صاحب سایت نمی‌بیند گوگل کدام صفحه‌ها را نمایه کرده، مردم با چه
 * عبارتی محصول‌ها را پیدا می‌کنند و sitemap خوانده شده یا نه. کد از متغیر
 * محیطی می‌آید تا بی‌تغییر کد گذاشته شود؛ خالی باشد، هیچ متایی ساخته نمی‌شود.
 */
function siteVerification(): Metadata["verification"] {
  const google = process.env.GOOGLE_SITE_VERIFICATION?.trim();
  const bing = process.env.BING_SITE_VERIFICATION?.trim();
  if (!google && !bing) return undefined;
  return {
    ...(google ? { google } : {}),
    ...(bing ? { other: { "msvalidate.01": bing } } : {}),
  };
}

/** تصویر پیش‌فرض — همان طرح عمومی کاتالوگ، رستر شده */
/** لوگوی کامل پمپ خانه، برش ۱۲۰۰×۶۳۰ */
const OG_FALLBACK = pal("/brand/og.jpg", "/brand/og-blue.jpg");

/** متادیتای پایه — مقادیر پیش‌فرض؛ `buildBaseMetadata` آن را با تنظیمات ترکیب می‌کند */
export const baseMetadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.name} | ${siteConfig.tagline}`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  // آیکن تب مرورگر و صفحهٔ اصلی گوشی؛ با رنگ سایت عوض می‌شود (src/lib/palette.ts)
  icons: {
    icon: [
      { url: pal("/favicon.ico", "/brand/favicon-blue.ico"), sizes: "48x48" },
      { url: pal("/brand/app-icon.png", "/brand/icon-512-blue.png"), sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: pal("/brand/apple-icon.png", "/brand/apple-icon-blue.png"), sizes: "180x180" }],
  },
  keywords: [
    "پمپ آب",
    "الکتروپمپ صنعتی",
    "واتر پمپ",
    "مخزن تحت فشار",
    "اتصالات صنعتی",
    "شیرآلات صنعتی",
    "قطعات پمپ",
    "مکانیکال سیل",
    "ترموستات مستغرق",
    "لوازم موتورخانه",
    "بوستر پمپ",
    "نصب و راه‌اندازی پمپ",
  ],
  authors: [{ name: siteConfig.legalName }],
  creator: siteConfig.legalName,
  publisher: siteConfig.legalName,
  formatDetection: { telephone: true, address: true, email: true },
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: siteConfig.locale,
    url: siteConfig.url,
    siteName: siteConfig.name,
    title: `${siteConfig.name} | ${siteConfig.tagline}`,
    description: siteConfig.description,
    /*
      صفحهٔ اصلی تنها صفحه‌ای بود که متادیتای خودش را نمی‌ساخت و به همین دلیل
      هیچ og:image نداشت. تصویر پیش‌فرض اینجا می‌نشیند تا هر صفحه‌ای که
      چیزی نمی‌دهد هم کارت بی‌تصویر ندهد.
    */
    images: [{ url: OG_FALLBACK, width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.name} | ${siteConfig.tagline}`,
    description: siteConfig.description,
    images: [OG_FALLBACK],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

/* -------------------------------------------------------------------------- */
/*  تصویر اشتراک‌گذاری                                                          */
/* -------------------------------------------------------------------------- */

/**
 * تصویری که در کارت اجتماعی و در داده ساختاریافته می‌آید.
 *
 * تا امروز همان فایل SVG محصول مستقیم در og:image می‌نشست. تگ سرِ جایش بود و
 * هر ممیزی‌ای که فقط وجود تگ را می‌سنجید سبز می‌شد — ولی **فیسبوک، واتساپ،
 * تلگرام، لینکدین و ایکس هیچ‌کدام SVG را رندر نمی‌کنند**، و گوگل هم SVG را
 * به‌عنوان تصویر Product نمی‌پذیرد. یعنی برای تقریباً کل کاتالوگ، لینکِ
 * به‌اشتراک‌گذاشته‌شده کارت بی‌تصویر می‌داد و محصول در نتایج، تصویری نداشت.
 *
 * عکس واقعی محصول (که رستر است) همیشه مقدم است. اگر نبود، همان طرحِ
 * نقشه‌کشیِ خودِ دسته به نسخهٔ PNG ۱۲۰۰×۶۳۰ نگاشت می‌شود که `npm run og:build`
 * ساخته است. اگر هیچ‌کدام، تصویر عمومی سایت.
 */
export function ogImage(url?: string | null): string {
  if (!url) return OG_FALLBACK;
  const placeholder = /^\/images\/products\/([^/]+)\.svg$/.exec(url);
  if (placeholder) return `/images/og/products/${placeholder[1]}.png`;
  // هر SVG دیگری هم به همان سرنوشت دچار است، پس به تصویر عمومی می‌افتد
  if (url.endsWith(".svg")) return OG_FALLBACK;
  return url;
}

/** ساخت متادیتای صفحه با canonical و Open Graph درست */
export function pageMetadata({
  title,
  description,
  path,
  image,
  imageSize,
  noIndex,
  type = "website",
  publishedTime,
}: {
  title: string;
  description?: string;
  path: string;
  image?: string | null;
  /** ابعاد واقعی خود `image` اگر معلوم است (عکس محصول مربع است، نه ۱۲۰۰×۶۳۰) */
  imageSize?: { width: number | null; height: number | null } | null;
  noIndex?: boolean;
  type?: "website" | "article";
  publishedTime?: string;
}): Metadata {
  const desc = truncate(stripHtml(description ?? siteConfig.description), 300);
  const url = absoluteUrl(path, siteConfig.url);
  const card = ogImage(image);
  /*
    کارت عمومی و تصویرهای ساخته‌شده در /images/og/ هر دو ۱۲۰۰×۶۳۰اند. عکس
    واقعی محصول یا خبر ابعاد خودش را دارد (عکس سازنده ۱۲۰۰×۱۲۰۰)؛ اعلام
    ۱۲۰۰×۶۳۰ برای آن باعث می‌شد تلگرام، واتس‌اپ و لینکدین پیش‌نمایش را با
    نسبت غلط بکشند یا ببرند. ابعاد نامعلوم اصلاً اعلام نمی‌شود.
  */
  const cardSize =
    card === OG_FALLBACK || card.startsWith("/images/og/")
      ? { width: 1200, height: 630 }
      : imageSize?.width && imageSize.height
        ? { width: imageSize.width, height: imageSize.height }
        : {};

  return {
    title,
    description: desc,
    alternates: { canonical: path },
    robots: noIndex ? { index: false, follow: false } : undefined,
    openGraph: {
      type,
      url,
      title,
      description: desc,
      siteName: siteConfig.name,
      locale: siteConfig.locale,
      images: [{ url: card, alt: title, ...cardSize }],
      ...(publishedTime ? { publishedTime } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: desc,
      images: [card],
    },
  };
}

/* -------------------------------------------------------------------------- */
/*  داده ساختاریافته (JSON-LD)                                                 */
/* -------------------------------------------------------------------------- */

/** داده ساختاریافته سازمان — با تنظیمات مدیر، وگرنه پیش‌فرض config */
export function organizationJsonLd(settings?: {
  name: string;
  description: string;
  contact: { address: string; phonesRaw: readonly string[] };
}) {
  const address = settings?.contact.address ?? siteConfig.contact.address;
  const phonesRaw = settings?.contact.phonesRaw ?? siteConfig.contact.phonesRaw;

  /*
    داده ساختاریافته یک ادعاست، نه یک نمایش.

    روی صفحه، نشانیِ «هنوز ثبت نشده است» و شمارهٔ ۰۲۱-۰۰۰۰۰۰۰۰ عمداً آشکارا
    جانشین‌اند تا به چشم بیایند. ولی همین مقادیر در JSON-LD مثل واقعیت منتشر
    می‌شدند: گوگل آن جمله را به‌عنوان streetAddress و آن شماره را به‌عنوان خط
    فروش می‌خواند.

    محک، مقایسه با همان پیش‌فرضی است که در مخزن نشسته — اگر مدیر مقدار واقعی
    را در تنظیمات گذاشته باشد، دیگر برابر پیش‌فرض نیست و منتشر می‌شود. حدس و
    الگوی متنی در کار نیست.

    Organization بدون address و contactPoint معتبر است؛ با نشانی نادرست، نه.
  */
  const addressRegistered = address.trim() !== "" && address !== siteConfig.contact.address;
  const phonesRegistered =
    phonesRaw.length > 0 && phonesRaw.join(",") !== siteConfig.contact.phonesRaw.join(",");
  /* `sameAs` فقط حساب‌های تأییدشده — نه صفحهٔ اصلی یک شبکهٔ اجتماعی */
  const verifiedSocial = siteConfig.social.filter((s) => s.verified).map((s) => s.href);

  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${siteConfig.url}/#organization`,
    name: siteConfig.legalName,
    alternateName: settings?.name ?? siteConfig.name,
    url: siteConfig.url,
    // لوگوی خود سایت (همان آیکن ۵۱۲ مانیفست): گوگل آن را کنار نام فروشگاه در نتایج نشان می‌دهد
    logo: absoluteUrl(pal("/brand/icon-512.png", "/brand/icon-512-blue.png"), siteConfig.url),
    description: settings?.description ?? siteConfig.description,
    // فقط وقتی سال تأسیس واقعی ثبت شده باشد در داده ساختاریافته منتشر می‌شود
    ...(siteConfig.foundedYear ? { foundingDate: String(siteConfig.foundedYear) } : {}),
    ...(addressRegistered
      ? { address: { "@type": "PostalAddress", streetAddress: address, addressCountry: "IR" } }
      : {}),
    ...(phonesRegistered
      ? {
          contactPoint: phonesRaw.map((phone) => ({
            "@type": "ContactPoint",
            telephone: phone,
            contactType: "sales",
            areaServed: "IR",
            availableLanguage: ["fa"],
          })),
        }
      : {}),
    ...(verifiedSocial.length > 0 ? { sameAs: verifiedSocial } : {}),
  };
}

export function websiteJsonLd(settings?: { name: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteConfig.url}/#website`,
    url: siteConfig.url,
    name: settings?.name ?? siteConfig.name,
    inLanguage: "fa-IR",
    publisher: { "@id": `${siteConfig.url}/#organization` },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${siteConfig.url}/products?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function breadcrumbJsonLd(items: { name: string; href: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.href, siteConfig.url),
    })),
  };
}

/**
 * عکس‌های Product: عکس‌های واقعی گالری (نه طرح SVG جانشین)، بی‌تکرار و مطلق.
 * وقتی عکس واقعی نیست همان تصویر OG ساخته‌شده برای طرح به کار می‌رود.
 */
function productJsonLdImages(images: string[] | undefined, fallback: string | null | undefined): string | string[] {
  const real = [...new Set((images ?? []).filter((url) => url && !url.endsWith(".svg")))];
  if (real.length === 0) return absoluteUrl(ogImage(fallback), siteConfig.url);
  const absolute = real.map((url) => (/^https?:\/\//.test(url) ? url : absoluteUrl(url, siteConfig.url)));
  return absolute.length === 1 ? absolute[0] : absolute;
}

export function productJsonLd(product: {
  name: string;
  slug: string;
  description?: string | null;
  sku?: string | null;
  /** کد مدل سازنده — همان چیزی که خریدار از روی پلاک پمپ در گوگل می‌زند */
  model?: string | null;
  brandName?: string | null;
  categoryName?: string | null;
  image?: string | null;
  /** همهٔ عکس‌های گالری به همان ترتیب؛ اگر خالی بود `image` به کار می‌رود */
  images?: string[];
  /** مشخصات فنی ثبت‌شده (دبی، ارتفاع، توان…) با واحدشان */
  specs?: { label: string; value: string; unit?: string | null }[];
  price?: number | null;
  priceMode: string;
  stockStatus: string;
}) {
  const availability =
    product.stockStatus === "IN_STOCK" || product.stockStatus === "LOW_STOCK"
      ? "https://schema.org/InStock"
      : product.stockStatus === "ORDER_ONLY"
        ? "https://schema.org/PreOrder"
        : "https://schema.org/OutOfStock";

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: truncate(stripHtml(product.description ?? ""), 400) || undefined,
    sku: product.sku ?? undefined,
    mpn: product.model?.trim() || undefined,
    brand: product.brandName ? { "@type": "Brand", name: product.brandName } : undefined,
    category: product.categoryName ?? undefined,
    image: productJsonLdImages(product.images, product.image),
    /*
      مشخصات فنی به زبان ماشین: گوگل این‌ها را برای فهم «پمپ ۱ اسب ۴۵ متری»
      و مقایسهٔ محصول به کار می‌برد. فقط همان داده‌ای که روی صفحه هست.
    */
    additionalProperty: product.specs?.length
      ? product.specs
          .filter((spec) => spec.label.trim() && spec.value.trim())
          .map((spec) => ({
            "@type": "PropertyValue",
            name: spec.label,
            value: spec.value,
            unitText: spec.unit?.trim() || undefined,
          }))
      : undefined,
    url: absoluteUrl(`/products/${product.slug}`, siteConfig.url),
    /*
      Offer فقط وقتی می‌آید که قیمتی برای گفتن باشد.

      گوگل Offer بدون price یا priceSpecification را نامعتبر می‌داند و کل
      داده‌ی ساختاریافتهٔ محصول را کنار می‌گذارد — یعنی برای اکثر کاتالوگ، که
      قیمتش استعلامی است، کارت محصولی در نتایج ساخته نمی‌شد. نبودنِ offers
      خطا نیست؛ Product بدون آن معتبر است و موجودی هنوز گفته می‌شود.
    */
    ...(product.priceMode === "PUBLIC" && product.price
      ? {
          offers: {
            "@type": "Offer",
            url: absoluteUrl(`/products/${product.slug}`, siteConfig.url),
            priceCurrency: "IRR",
            // قیمت به ریال گزارش می‌شود (۱ تومان = ۱۰ ریال)
            price: product.price * 10,
            availability,
            seller: { "@id": `${siteConfig.url}/#organization` },
          },
        }
      : {}),
    /*
      برای محصول استعلامی هیچ `availability` منتشر نمی‌شود.

      قبلاً روی خودِ Product می‌نشست، ولی `availability` در schema.org اصلاً
      خاصیتِ Product نیست — فقط روی Offer و Demand تعریف شده. یعنی آن مقدار
      هیچ‌وقت خوانده نمی‌شد و فقط ظاهرِ درستی داشت. راه درستش Offer است، و
      Offer بدون price هم (طبق همان دلیلِ بالا) کل داده را بی‌اعتبار می‌کند.
      پس چیزی گفته نمی‌شود؛ نگفتن، از گفتنِ در جای نادرست بهتر است.
    */
  };
}

export function articleJsonLd(post: {
  title: string;
  slug: string;
  excerpt?: string | null;
  coverUrl?: string | null;
  publishedAt?: Date | string | null;
  authorName?: string | null;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.excerpt ?? undefined,
    // گوگل SVG را تصویر Article نمی‌پذیرد؛ همان نگاشت og:image (طرح SVG → PNG ساخته‌شده)
    image: post.coverUrl ? absoluteUrl(ogImage(post.coverUrl), siteConfig.url) : undefined,
    datePublished: post.publishedAt ? new Date(post.publishedAt).toISOString() : undefined,
    author: { "@type": "Organization", name: post.authorName ?? siteConfig.legalName },
    publisher: { "@id": `${siteConfig.url}/#organization` },
    mainEntityOfPage: absoluteUrl(`/news/${post.slug}`, siteConfig.url),
    inLanguage: "fa-IR",
  };
}

/** کامپوننت درج JSON-LD */
export function JsonLd({ data }: { data: object | object[] }) {
  return (
    <script
      type="application/ld+json"
       
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
