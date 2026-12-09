import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";

import { Breadcrumb } from "@/components/site/breadcrumb";
import { NotchedCard } from "@/components/site/notched-card";
import { AmbientBackdrop } from "@/components/ui/ambient-backdrop";
import { JsonLd, articleJsonLd, pageMetadata } from "@/lib/seo";
import { decodeRouteParam, formatDate, toFaDigits } from "@/lib/utils";
import {
  getAllPostSlugs,
  getPostBySlug,
  getRelatedPosts,
  incrementPostView,
} from "@/modules/content/queries";

type Params = Promise<{ slug: string }>;

export const revalidate = 1800;

export async function generateStaticParams() {
  try {
    const slugs = await getAllPostSlugs();
    return slugs.map((row) => ({ slug: row.slug }));
  } catch (error) {
    console.error("[news] generateStaticParams ناموفق بود:", error);
    return [];
  }
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug: rawSlug } = await params;
  const slug = decodeRouteParam(rawSlug);
  const data = await getPostBySlug(slug);
  if (!data) return pageMetadata({ title: "مطلب یافت نشد", path: `/news/${slug}`, noIndex: true });

  const { post } = data;
  return pageMetadata({
    title: post.metaTitle ?? post.title,
    description: post.metaDescription ?? post.excerpt ?? undefined,
    path: `/news/${post.slug}`,
    image: post.coverUrl,
    type: "article",
    publishedTime: post.publishedAt?.toISOString(),
  });
}

export default async function PostPage({ params }: { params: Params }) {
  const { slug: rawSlug } = await params;
  const slug = decodeRouteParam(rawSlug);
  const data = await getPostBySlug(slug);
  if (!data) notFound();

  const { post, authorName } = data;
  const related = await getRelatedPosts(post.id, post.category);
  const toc = tableOfContents(post.content);

  after(() => incrementPostView(post.id));

  return (
    <>
      <JsonLd
        data={articleJsonLd({
          title: post.title,
          slug: post.slug,
          excerpt: post.excerpt,
          coverUrl: post.coverUrl,
          publishedAt: post.publishedAt,
          authorName,
        })}
      />

      {/* سربرگ با پس‌زمینهٔ زندهٔ هیرو، مثل بقیهٔ صفحه‌های داخلی */}
      <header className="relative isolate overflow-hidden border-b border-[var(--border-hairline)] bg-[var(--bg-elev-1)]">
        <AmbientBackdrop contained className="[mask-image:linear-gradient(to_bottom,#000_50%,transparent)]" />
        <div className="shell pb-12 pt-2 sm:pb-16">
          <Breadcrumb
            items={[
              { name: "اخبار و مقالات", href: "/news" },
              { name: post.category, href: `/news?category=${encodeURIComponent(post.category)}` },
              { name: post.title, href: `/news/${post.slug}` },
            ]}
          />
          <div className="mx-auto mt-6 max-w-3xl text-center sm:mt-10">
            <Link
              href={`/news?category=${encodeURIComponent(post.category)}`}
              className="inline-flex rounded-full border border-[var(--border-brand)] bg-[var(--brand-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--brand-text)] transition-colors hover:bg-[var(--brand)] hover:text-[var(--fg-on-brand)]"
            >
              {post.category}
            </Link>
            <h1 className="mt-5 text-balance font-display text-[1.9rem] font-black leading-[1.4] tracking-tight sm:text-[2.6rem]">
              {post.title}
            </h1>
            {post.excerpt && (
              <p className="mx-auto mt-5 max-w-2xl text-pretty text-[0.95rem] leading-9 text-[var(--fg-muted)]">{post.excerpt}</p>
            )}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-xs text-[var(--fg-secondary)]">
              <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-glass-strong)] px-3 py-1.5 backdrop-blur-sm">
                <time dateTime={post.publishedAt?.toISOString()}>{formatDate(post.publishedAt)}</time>
              </span>
              <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-glass-strong)] px-3 py-1.5 backdrop-blur-sm">
                {toFaDigits(post.readingMinutes)} دقیقه مطالعه
              </span>
              {authorName && (
                <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-glass-strong)] px-3 py-1.5 backdrop-blur-sm">
                  {authorName}
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      <article className="shell pb-16">
        {post.coverUrl && (
          <div className="relative mx-auto -mt-6 aspect-[21/9] max-w-5xl overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] shadow-[var(--shadow-lg)] sm:-mt-8">
            <Image
              src={post.coverUrl}
              alt={post.title}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 64rem"
              className="object-cover"
            />
          </div>
        )}

        <div className="mx-auto mt-10 grid max-w-5xl gap-10 lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-14">
          <div className="min-w-0">
            <PostBody content={post.content} />

            {post.tags.length > 0 && (
              <div className="mt-10 flex flex-wrap gap-2 border-t border-[var(--border-hairline)] pt-6">
                {post.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-[var(--border-hairline)] px-3 py-1.5 text-xs text-[var(--fg-muted)]"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* کنار متن: فهرست بخش‌ها و راه کوتاه به استعلام */}
          <aside className="lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:self-start">
            {toc.length > 0 && (
              <nav aria-label="در این مقاله" className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] p-5">
                <p className="mb-3 text-micro font-semibold text-[var(--fg-subtle)]">در این مقاله</p>
                <ol className="space-y-2.5">
                  {toc.map((item, i) => (
                    <li key={item.id}>
                      <a
                        href={`#${item.id}`}
                        className="flex gap-2.5 text-meta leading-6 text-[var(--fg-secondary)] transition-colors hover:text-[var(--brand)]"
                      >
                        <span className="font-mono text-micro text-[var(--brand-text)]">{toFaDigits(String(i + 1).padStart(2, "0"))}</span>
                        {item.title}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            )}
            <div className="mt-4 rounded-xl border border-[var(--border-brand)] bg-[var(--brand-soft)] p-5">
              <p className="font-display text-sm font-bold">قطعه‌ش رو لازم دارید؟</p>
              <p className="mt-1.5 text-micro leading-6 text-[var(--fg-muted)]">
                مدل دستگاه رو بنویسید یا از خودش عکس بفرستید، قیمت و موجودی رو می‌گیم.
              </p>
              <Link
                href="/quote"
                className="press mt-4 flex h-10 items-center justify-center rounded-md bg-[var(--brand)] text-meta font-semibold text-[var(--fg-on-brand)] transition-colors hover:bg-[var(--brand-hover)]"
              >
                ثبت سفارش
              </Link>
            </div>
          </aside>
        </div>
      </article>

      {related.length > 0 && (
        <section className="border-t border-[var(--border-hairline)] bg-[var(--bg-elev-1)] py-14">
          <div className="shell mx-auto max-w-5xl">
            <h2 className="mb-6 font-display text-xl font-bold">مطالب مرتبط</h2>
            <ul className="grid gap-6 sm:grid-cols-3">
              {related.map((item) => (
                <li key={item.id}>
                  <NotchedCard
                    href={`/news/${item.slug}`}
                    title={item.title}
                    image={item.coverUrl}
                    badge={item.category}
                    meta={
                      <>
                        <span>{formatDate(item.publishedAt)}</span>
                        <span aria-hidden>·</span>
                        <span>{toFaDigits(item.readingMinutes)} دقیقه</span>
                      </>
                    }
                  />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}

/** سرتیترهای ### متن، برای فهرست کنار مقاله؛ شناسه‌ها با PostBody یکی‌اند */
function tableOfContents(content: string) {
  return content
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("### "))
    .map((line, i) => ({ id: `section-${i + 1}`, title: line.replace("### ", "") }));
}

/**
 * رندر متن مطلب.
 *
 * عمداً از یک کتابخانه markdown استفاده نشده: محتوا از پنل مدیریت می‌آید و
 * تزریق HTML خام ریسک XSS دارد. این رندرر فقط زیرمجموعه‌ای امن و کنترل‌شده
 * (تیتر، نقل‌قول، فهرست، پاراگراف) را پشتیبانی می‌کند.
 */
function PostBody({ content }: { content: string }) {
  // سرتیتری که بی خط خالی به فهرست زیرش چسبیده، بلوک جدا می‌شود؛ وگرنه کل فهرست
  // داخل سرتیتر می‌افتاد
  const blocks = content
    .split("\n\n")
    .flatMap((block) => block.split(/\n(?=### )|(?<=^### [^\n]*)\n/));
  // شمارهٔ هر سرتیتر از پیش، تا شناسه‌ها با فهرست کنار مقاله یکی باشند
  const headingNo = blocks.map((_, i) => blocks.slice(0, i + 1).filter((b) => b.trim().startsWith("### ")).length);

  return (
    <div className="article-body space-y-5">
      {blocks.map((block, index) => {
        const trimmed = block.trim();

        if (trimmed.startsWith("### ")) {
          return (
            <h2
              key={index}
              id={`section-${headingNo[index]}`}
              className="!mt-12 flex scroll-mt-28 items-center gap-3 font-display text-xl font-bold sm:text-2xl"
            >
              <span className="h-6 w-1 shrink-0 rounded-full bg-[var(--brand)]" aria-hidden />
              {trimmed.replace("### ", "")}
            </h2>
          );
        }

        if (trimmed.startsWith("> ")) {
          return (
            <blockquote
              key={index}
              className="border-s-2 border-[var(--brand)] bg-[var(--brand-soft)] px-6 py-5 text-sm leading-9 text-[var(--fg-secondary)]"
            >
              {trimmed.replace(/^> /gm, "")}
            </blockquote>
          );
        }

        if (/^[-*] /m.test(trimmed)) {
          const items = trimmed.split("\n").filter((line) => /^[-*] /.test(line.trim()));
          return (
            <ul key={index} className="space-y-2.5 ps-1">
              {items.map((item, i) => (
                <li key={i} className="flex items-start gap-3 text-sm leading-9 text-[var(--fg-secondary)]">
                  <span className="mt-3.5 size-1.5 shrink-0 rounded-full bg-[var(--brand)]" aria-hidden />
                  <span>{renderInline(item.replace(/^[-*] /, ""))}</span>
                </li>
              ))}
            </ul>
          );
        }

        if (/^\d+\. /m.test(trimmed)) {
          const items = trimmed.split("\n").filter((line) => /^\d+\. /.test(line.trim()));
          return (
            <ol key={index} className="space-y-2.5">
              {items.map((item, i) => (
                <li key={i} className="flex items-start gap-3 text-sm leading-9 text-[var(--fg-secondary)]">
                  <span className="mt-1.5 grid size-6 shrink-0 place-items-center rounded-full bg-[var(--brand-soft)] font-mono text-micro text-[var(--brand)]">
                    {toFaDigits(i + 1)}
                  </span>
                  <span>{renderInline(item.replace(/^\d+\. /, ""))}</span>
                </li>
              ))}
            </ol>
          );
        }

        return (
          <p key={index} className="text-[0.95rem] leading-9 text-[var(--fg-secondary)]">
            {renderInline(trimmed)}
          </p>
        );
      })}
    </div>
  );
}

/** پررنگ‌سازی **متن** — تنها قالب‌بندی درون‌خطی پشتیبانی‌شده */
function renderInline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, index) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={index} className="font-semibold text-[var(--fg-primary)]">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <span key={index}>{part}</span>
    ),
  );
}
