import Image from "next/image";
import Link from "next/link";

import { DrawOnView } from "@/components/motion/draw-on-view";
import { AutoRail } from "@/components/motion/auto-rail";
import { Reveal } from "@/components/motion/reveal";
import { SpotlightTile } from "@/components/motion/spotlight-tile";
import { AmbientBackdrop } from "@/components/ui/ambient-backdrop";
import { DomainIcon } from "@/components/ui/icons";
import { Section, SectionHeading } from "@/components/site/section";
import { SolutionCard } from "@/components/site/solution-card";
import { cn, formatDate, toFaDigits, truncate } from "@/lib/utils";
import type { CategoryNode } from "@/modules/catalog/queries";
import type { SiteSettings } from "@/modules/settings/queries";
import type { SolutionSummary } from "@/modules/solutions/queries";

/* -------------------------------------------------------------------------- */
/*  دسته‌بندی‌ها — چیدمان بنتو                                                 */
/* -------------------------------------------------------------------------- */

/**
 * گروه‌های کاتالوگ — بنتو (الهام از «Bento Grid» و «Spotlight Card» در 21st.dev).
 *
 * گروه اول کاشی بزرگ است و زیردسته‌هایش را به‌صورت تراشه نشان می‌دهد. نقشهٔ
 * خطی هر گروه وقتی کاشی دیده شد خودش را می‌کشد («Line Draw SVG») و نور مسی
 * دنبال نشانگر می‌آید. بقیهٔ کاشی‌ها کوچک‌ترند تا شبکه ریتم داشته باشد.
 */
export function CategoriesSection({ categories }: { categories: CategoryNode[] }) {
  const groups = categories.slice(0, 5);
  const [lead, ...rest] = groups;
  if (!lead) return null;

  return (
    <Section id="categories">
      <div className="shell">
        <SectionHeading
          eyebrow="دسته‌بندی محصولات"
          title="از بلبرینگ تا مشعل، همه توی یه قفسه"
          description="کاتالوگ بر اساس جای قطعه توی سیستم دسته‌بندی شده، نه برند. یعنی زودتر به قطعه‌ای که لازم دارید می‌رسید."
          action={{ label: "همه محصولات", href: "/products" }}
        />

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-[repeat(2,minmax(15rem,auto))]">
          <Reveal variant="up" className="sm:col-span-2 lg:row-span-2">
            <GroupTile group={lead} lead />
          </Reveal>
          {rest.map((group, index) => (
            <Reveal
              key={group.id}
              delay={(index + 1) * 70}
              variant="up"
              // شیرآلات آذر روی موبایل نمایش داده نمی‌شود؛ از منو و کاتالوگ در دسترس است
              className={cn("h-full", index === 3 && "lg:col-span-1", group.slug === "azar-valves" && "max-sm:hidden")}
            >
              <GroupTile group={group} />
            </Reveal>
          ))}
        </div>
      </div>
    </Section>
  );
}

function GroupTile({ group, lead }: { group: CategoryNode; lead?: boolean }) {
  return (
    <SpotlightTile
      className={cn(
        "brackets group relative flex h-full flex-col overflow-hidden rounded-lg border",
        "border-[var(--border-subtle)] bg-[var(--bg-elev-1)] transition-[border-color,--spot-color] duration-300",
        "hover:border-[var(--border-brand)]",
        lead ? "p-7 sm:p-9" : "p-5 sm:p-6",
      )}
    >
      {/* نقشهٔ بزرگ پس‌زمینه که خودش را می‌کشد */}
      <DrawOnView
        className={cn(
          "pointer-events-none absolute text-[var(--brand)] opacity-25 transition-opacity duration-300 group-hover:opacity-60",
          lead ? "-bottom-10 -end-10 size-80" : "-bottom-6 -end-6 size-36",
        )}
      >
        <DomainIcon name={group.icon} className="size-full" strokeWidth={lead ? 1 : 1.6} />
      </DrawOnView>

      <span className="relative font-mono text-label text-[var(--fg-subtle)]">
        {toFaDigits(group.productCount)} قلم · {toFaDigits(group.children.length)} دسته
      </span>

      <h3
        className={cn(
          "relative mt-3 font-display font-bold transition-colors group-hover:text-[var(--brand-text)]",
          lead ? "text-display-2" : "text-lg",
        )}
      >
        <Link href={`/products?category=${group.slug}`} className="after:absolute after:inset-0">
          {group.name}
        </Link>
      </h3>

      {group.description && (
        <p className={cn("relative mt-2 text-[var(--fg-muted)]", lead ? "max-w-md text-lead" : "clamp-2 text-meta")}>
          {group.description}
        </p>
      )}

      {lead && group.children.length > 0 && (
        <ul className="relative z-10 mt-auto flex max-w-lg flex-wrap gap-2 pt-8">
          {group.children.map((child) => (
            <li key={child.id}>
              <Link
                href={`/products?category=${child.slug}`}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-base)] py-1.5 ps-2 pe-3 text-micro transition-colors hover:border-[var(--border-brand)] hover:text-[var(--brand-text)]"
              >
                <DomainIcon name={child.icon} className="size-5 text-[var(--brand)]" strokeWidth={6} />
                {child.name}
                <span className="font-mono text-[var(--fg-subtle)]">{toFaDigits(child.productCount)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </SpotlightTile>
  );
}

/* -------------------------------------------------------------------------- */
/*  راهکارها                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * ورود به کاتالوگ از مسیر «مسئله» به‌جای «نام محصول».
 *
 * ترکیب عمداً نامتقارن است: یک راهکار شاخص بزرگ در یک ستون و بقیه به‌صورت
 * فهرست فشرده در ستون کناری. روی موبایل، فهرست زیر کارت شاخص می‌نشیند و
 * ترتیب خواندن حفظ می‌شود.
 */
export function SolutionsSection({ summaries }: { summaries: SolutionSummary[] }) {
  if (summaries.length === 0) return null;

  const [lead, ...others] = summaries;

  return (
    <Section id="solutions" className="border-t border-[var(--border-hairline)] bg-[var(--bg-elev-1)]">
      <div className="shell">
        <SectionHeading
          eyebrow="راهکارها"
          title="اسم محصول رو نمی‌دونید؟ از مشکلش شروع کنید"
          description="از علامتی که می‌بینید یا صدایی که می‌شنوید شروع کنید؛ قطعه‌هایی که احتمالاً مقصرن رو کنار هم نشونتون می‌دیم."
          action={{ label: "همه راهکارها", href: "/solutions" }}
        />

        <div className="grid gap-4 lg:grid-cols-12">
          {lead && (
            <Reveal className="lg:col-span-5">
              <SolutionCard summary={lead} variant="feature" index={0} />
            </Reveal>
          )}

          {others.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2 lg:col-span-7 lg:content-start">
              {others.map((summary, index) => (
                <Reveal key={summary.solution.slug} delay={80 + index * 70}>
                  <Link
                    href={`/solutions/${summary.solution.slug}`}
                    className="group flex h-full items-start gap-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] p-5 transition-all duration-400 [transition-timing-function:var(--ease-out-expo)] hover:-translate-y-0.5 hover:border-[var(--border-brand)] hover:shadow-[var(--shadow-md)]"
                  >
                    <span className="grid size-11 shrink-0 place-items-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-inset)] text-[var(--brand)] transition-all duration-300 group-hover:border-[var(--border-brand)] group-hover:bg-[var(--brand-soft)]">
                      <DomainIcon name={summary.solution.icon} className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold transition-colors group-hover:text-[var(--brand)]">
                        {summary.solution.name}
                      </span>
                      <span className="clamp-2 mt-1.5 block text-meta leading-6 text-[var(--fg-muted)]">
                        {summary.solution.question}
                      </span>
                    </span>
                  </Link>
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </div>
    </Section>
  );
}

/* -------------------------------------------------------------------------- */
/*  مزیت‌ها                                                                     */
/* -------------------------------------------------------------------------- */

const advantages = [
  {
    icon: "gauge",
    title: "تطبیق با کد فنی",
    body: "هر قلم با کد فنی و ابعاد ثبت شده. اگه کد ندارید، از روی پلاک یا نمونهٔ قطعه معادلش رو پیدا می‌کنیم.",
  },
  {
    icon: "certificate",
    title: "جدول مشخصات برای هر قلم",
    body: "قطر، جنس، رنج فشار و دما رو قبل از خرید می‌بینید؛ لازم نیست اول بخرید بعد ببینید جا می‌افته یا نه.",
  },
  {
    icon: "install",
    title: "موجوده یا باید سفارش داد؟",
    body: "کنار هر قلم نوشتیم. اگه سفارشیه، چند روز طول می‌کشه رو هم نوشتیم.",
  },
  {
    icon: "support",
    title: "یک‌جا برای تعمیرکار",
    body: "قطعات پمپ، کنترل مشعل و لوازم موتورخانه توی یه لیست استعلام؛ یه تماس به‌جای پنج‌تا مغازه.",
  },
] as const;

/**
 * «چرا ما» — چیدمان تحریریه‌ای با تیتر در ستون کناری.
 *
 * پیش‌تر این بخش هم مثل بقیه «تیتر وسط‌چین + شبکه چهارستونی» بود. وقتی
 * پشت سر هم چند بخش با همین ریتم بیایند، صفحه به فهرست تبدیل می‌شود نه
 * روایت. اینجا تیتر در ستون سمت راست می‌چسبد و مزیت‌ها به‌صورت فهرست
 * عمودی با شماره‌های بزرگ در ستون کناری اسکرول می‌شوند.
 */
export function AdvantagesSection() {
  return (
    <Section blueprint className="isolate overflow-clip border-y border-[var(--border-hairline)] bg-[var(--bg-elev-1)]">
      {/* حالت «اخگر»: رنگ مسی، با چرخش و زاویهٔ دیگر؛ از سمت تیتر محو می‌شه */}
      <AmbientBackdrop
        contained
        variant="ember"
        intensity={0.8}
        className="[mask-image:linear-gradient(to_left,#000_10%,transparent_75%)]"
      />
      <div className="shell">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,22rem)_1fr] lg:gap-20">
          <Reveal>
            <div className="lg:sticky lg:top-[calc(var(--header-h)+3rem)]">
              <SectionHeading
                eyebrow="چرا ما"
                title="قطعه رو با کد می‌فروشیم، نه با حدس"
                description="قطعهٔ یدکی وقتی به درد می‌خوره که دقیقاً جا بیفته. کل کار ما همینه."
                align="stack"
              />
              <Link
                href="/services"
                className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-[var(--brand-text)] transition-all duration-300 hover:gap-3"
              >
                خدمات فنی ما
                <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
                  <path d="M10 3 5 8l5 5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </Link>
            </div>
          </Reveal>

          <ul className="stack-divider [&>li:first-child>div]:pt-0">
            {advantages.map((item, index) => (
              <Reveal key={item.title} as="li" delay={index * 70}>
                <div className="group flex gap-5 py-7 sm:gap-8">
                  <span
                    className="shrink-0 font-mono text-[1.75rem] font-bold leading-none text-[var(--fg-subtle)] transition-colors duration-500 group-hover:text-[var(--brand-text)] sm:text-[2.25rem]"
                    aria-hidden
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="mb-3 flex items-center gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand-text)] transition-transform duration-500 [transition-timing-function:var(--ease-spring)] group-hover:scale-110">
                        <DomainIcon name={item.icon} className="size-5" />
                      </span>
                      <h3 className="font-display text-lg font-bold">{item.title}</h3>
                    </div>
                    {/* اندازه سطر محدود می‌شود؛ ستون فهرست پهن است و بدون
                        این سقف، خطوط برای خواندن راحت طولانی می‌شوند */}
                    <p className="max-w-[62ch] text-meta text-[var(--fg-muted)]">{item.body}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  );
}

/* -------------------------------------------------------------------------- */
/*  فرآیند سفارش                                                                */
/* -------------------------------------------------------------------------- */

const steps = [
  { title: "انتخاب و استعلام", body: "قطعه‌ها رو به لیست استعلام اضافه کنید. اگه مطمئن نیستید، مدل پمپ یا مشعل رو بنویسید." },
  { title: "چک کردن سازگاری", body: "می‌بینیم قطعه به دستگاهتون می‌خوره یا نه. اگه نخوره، معادلش رو می‌گیم." },
  { title: "قیمت و تأیید", body: "قیمت همون روز و زمان تحویل رو براتون پیامک می‌کنیم. تا تأیید نکنید، چیزی قطعی نیست." },
  { title: "تحویل", body: "حضوری بیاید ببرید، یا با پست و باربری می‌فرستیم." },
] as const;

export function ProcessSection() {
  return (
    <Section>
      <div className="shell">
        <SectionHeading
          eyebrow="فرآیند خرید"
          title="خرید از ما چطوریه؟"
          description="قیمت قطعه‌های تأسیساتی هر هفته عوض می‌شه. برای همین اول مطمئن می‌شیم قطعه درسته، بعد قیمت همون روز رو می‌دیم."
        />

        <AutoRail
          as="ol"
          mode="slide"
          interval={1500}
          className="m-rail m-rail-cards relative grid gap-8 [--rail-item:72%] sm:grid-cols-2 lg:grid-cols-4 lg:gap-6"
        >
          {/* خط اتصال مراحل */}
          <span
            className="pointer-events-none absolute inset-x-0 top-6 hidden h-px bg-gradient-to-l from-transparent via-[var(--border-brand)] to-transparent lg:block"
            aria-hidden
          />

          {steps.map((step, index) => (
            <Reveal key={step.title} delay={index * 90} as="li" className="relative">
              <div className="relative">
                <span className="relative z-10 mb-5 grid size-12 place-items-center rounded-full border border-[var(--border-brand)] bg-[var(--bg-base)] font-mono text-sm font-bold text-[var(--brand)]">
                  {toFaDigits(index + 1)}
                </span>
                <h3 className="mb-2.5 font-display text-base font-bold">{step.title}</h3>
                <p className="text-meta leading-7 text-[var(--fg-muted)]">{step.body}</p>
              </div>
            </Reveal>
          ))}
        </AutoRail>
      </div>
    </Section>
  );
}

/* -------------------------------------------------------------------------- */
/*  برندها — نوار متحرک                                                        */
/* -------------------------------------------------------------------------- */

/** بیش از این تعداد، نوار را طولانی‌تر نمی‌کند — فقط پاسخ را سنگین‌تر */
const MARQUEE_LIMIT = 24;
/** عرض کارت (w-52) به‌علاوهٔ فاصله (gap-3) */
const MARQUEE_CARD_PX = 208 + 12;
/**
 * سرعت نوار (پیکسل بر ثانیه). قبلاً ۳۲۰ برای همه بود و تند به نظر می‌رسید؛
 * روی صفحهٔ بزرگ که مسیر بیشتری جلوی چشم است، کندتر از موبایل می‌رود.
 */
const MARQUEE_SPEED_MOBILE = 250;
const MARQUEE_SPEED_DESKTOP = 205;

export function BrandsSection({
  brands,
}: {
  brands: {
    id: string;
    name: string;
    latinName: string | null;
    slug: string;
    country: string | null;
    productCount: number;
  }[];
}) {
  /*
    نوار برندها همهٔ ۶۱ برند را دوبار رندر می‌کرد — یک‌بار برای دیده‌شدن و
    یک‌بار برای حلقه‌شدنِ بی‌درز. ۱۲۲ کارت، که در پاسخِ تولید ۶۹ کیلوبایت فقط
    className بود و بخش بزرگی از ۲۰۵ کیلوبایت RSC صفحهٔ اصلی.

    برندِ بی‌محصول هم در نوار بود و لینکش به صفحه‌ای خالی می‌رفت؛ ۴ تا از ۶۱.
    نوار یک نشانهٔ اعتماد است نه فهرست — فهرست کامل در `‎/brands` است و دکمه‌اش
    همین بالا هست.
  */
  const shown = brands.filter((brand) => brand.productCount > 0).slice(0, MARQUEE_LIMIT);
  if (shown.length === 0) return null;
  const loop = [...shown, ...shown];

  /*
    مدت حرکت با تعداد کارت‌ها می‌آید، نه عددی ثابت: keyframe نصف مسیر را
    می‌پیماید، پس مسیرِ کوتاه‌تر با همان ۴۲ ثانیه کندتر می‌شد. این‌طور سرعت
    دیداری ثابت می‌ماند هر چند تا برند باشد.
  */
  const trackPx = shown.length * MARQUEE_CARD_PX;
  const durationMobile = Math.round(trackPx / MARQUEE_SPEED_MOBILE);
  const durationDesktop = Math.round(trackPx / MARQUEE_SPEED_DESKTOP);

  return (
    <Section className="border-y border-[var(--border-hairline)] bg-[var(--bg-elev-1)] py-14">
      <div className="shell mb-8">
        {/*
          عنوان قبلی «نمایندگی‌ها / برندهایی که به آن‌ها اعتماد می‌کنیم» بود که
          به‌طور ضمنی ادعای نمایندگی رسمی این برندها را می‌رساند. تا زمانی که
          قرارداد نمایندگی واقعی وجود نداشته باشد، عنوان صرفاً واقعیت کاتالوگ را
          بیان می‌کند.
        */}
        <SectionHeading
          eyebrow="برندها"
          title="برندهای موجود در کاتالوگ"
          className="mb-0"
          action={{ label: "همه برندها", href: "/brands" }}
        />
      </div>

      {/* نوار متحرک — با هاور متوقف می‌شود و در حالت reduced-motion ساکن است */}
      <div
        className="group relative overflow-hidden"
        style={{
          maskImage: "linear-gradient(to left, transparent, #000 8%, #000 92%, transparent)",
          WebkitMaskImage: "linear-gradient(to left, transparent, #000 8%, #000 92%, transparent)",
        }}
      >
        <div
          className="flex w-max gap-3 [animation-duration:var(--marquee-m)] group-hover:[animation-play-state:paused] motion-reduce:animate-none sm:[animation-duration:var(--marquee-d)]"
          style={
            {
              animationName: "aria-marquee",
              animationTimingFunction: "linear",
              animationIterationCount: "infinite",
              "--marquee-m": `${durationMobile}s`,
              "--marquee-d": `${durationDesktop}s`,
            } as React.CSSProperties
          }
        >
          {loop.map((brand, index) => (
            <Link
              key={`${brand.id}-${index}`}
              href={`/brands/${brand.slug}`}
              className="flex h-24 w-52 shrink-0 flex-col items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] transition-all duration-300 hover:border-[var(--border-brand)] hover:bg-[var(--brand-soft)]"
            >
              <span className="font-display text-base font-bold text-[var(--fg-primary)]">{brand.name}</span>
              {brand.latinName && (
                <span className="font-mono text-micro tracking-[0.18em] text-[var(--fg-subtle)]">
                  {brand.latinName.toUpperCase()}
                </span>
              )}
              {brand.country && (
                <span className="text-micro text-[var(--fg-muted)]">{brand.country}</span>
              )}
            </Link>
          ))}
        </div>
      </div>
    </Section>
  );
}

/* -------------------------------------------------------------------------- */
/*  پروژه‌ها                                                                    */
/* -------------------------------------------------------------------------- */

export function ProjectsSection({
  projects,
}: {
  projects: {
    id: string;
    title: string;
    slug: string;
    client: string | null;
    location: string | null;
    year: string | null;
    capacity: string | null;
    summary: string | null;
    coverUrl: string | null;
  }[];
}) {
  if (projects.length === 0) return null;

  return (
    <Section>
      <div className="shell">
        <SectionHeading
          eyebrow="کارنامه اجرایی"
          title="پروژه‌هایی که تحویل دادیم"
          description="موتورخونه‌ها و ساختمون‌هایی که قطعه‌شون رو از ما گرفتن."
          action={{ label: "همه پروژه‌ها", href: "/projects" }}
        />

        <div className="grid gap-4 lg:grid-cols-3">
          {projects.slice(0, 3).map((project, index) => (
            <Reveal key={project.id} delay={index * 90} variant="up">
              <article className="group relative h-full overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] transition-all duration-500 [transition-timing-function:var(--ease-out-expo)] hover:-translate-y-1 hover:border-[var(--border-brand)] hover:shadow-[var(--shadow-lg)]">
                <div className="relative aspect-16/10 overflow-hidden bg-[var(--bg-inset)]">
                  {project.coverUrl && (
                    <Image
                      src={project.coverUrl}
                      alt=""
                      fill
                      sizes="(max-width: 1024px) 100vw, 33vw"
                      className="object-cover transition-transform duration-700 [transition-timing-function:var(--ease-out-expo)] group-hover:scale-105"
                    />
                  )}
                  <span className="absolute inset-0 bg-gradient-to-t from-[var(--bg-elev-1)] via-transparent to-transparent" aria-hidden />
                  {project.year && (
                    <span className="absolute end-3 top-3 rounded-full border border-[var(--border-brand)] bg-[var(--bg-glass-strong)] px-2.5 py-1 font-mono text-micro text-[var(--brand)] backdrop-blur-sm">
                      {project.year}
                    </span>
                  )}
                </div>

                <div className="p-5">
                  <h3 className="mb-2 clamp-2 font-display text-base font-bold leading-7 transition-colors group-hover:text-[var(--brand)]">
                    {project.title}
                  </h3>
                  {project.summary && (
                    <p className="clamp-2 text-meta leading-7 text-[var(--fg-muted)]">
                      {project.summary}
                    </p>
                  )}
                  <dl className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-[var(--border-hairline)] pt-4 text-micro">
                    {project.location && (
                      <div>
                        <dt className="text-[var(--fg-subtle)]">موقعیت</dt>
                        <dd className="mt-0.5 font-medium text-[var(--fg-secondary)]">{project.location}</dd>
                      </div>
                    )}
                    {project.capacity && (
                      <div>
                        <dt className="text-[var(--fg-subtle)]">ظرفیت</dt>
                        <dd className="mt-0.5 font-medium text-[var(--fg-secondary)]">{project.capacity}</dd>
                      </div>
                    )}
                  </dl>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </Section>
  );
}

/* -------------------------------------------------------------------------- */
/*  اخبار                                                                       */
/* -------------------------------------------------------------------------- */

export function NewsSection({
  posts,
}: {
  posts: {
    id: string;
    title: string;
    slug: string;
    excerpt: string | null;
    category: string;
    coverUrl: string | null;
    readingMinutes: number;
    publishedAt: Date | null;
  }[];
}) {
  if (posts.length === 0) return null;

  return (
    <Section className="border-t border-[var(--border-hairline)] bg-[var(--bg-elev-1)]">
      <div className="shell">
        <SectionHeading
          eyebrow="دانش فنی"
          title="مقالات و اخبار"
          description="عیب‌یابی و انتخاب قطعه، به زبان ساده."
          action={{ label: "همه مطالب", href: "/news" }}
        />

        <AutoRail mode="deck" interval={3500} label="مقاله‌ها" className="grid gap-4 md:grid-cols-3">
          {posts.slice(0, 3).map((post, index) => (
            <Reveal key={post.id} delay={index * 90}>
              <Link
                href={`/news/${post.slug}`}
                className="group flex h-full flex-col overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] transition-all duration-500 [transition-timing-function:var(--ease-out-expo)] hover:-translate-y-1 hover:border-[var(--border-brand)] hover:shadow-[var(--shadow-lg)]"
              >
                <div className="relative aspect-16/9 overflow-hidden bg-[var(--bg-inset)]">
                  {post.coverUrl && (
                    <Image
                      src={post.coverUrl}
                      alt=""
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover transition-transform duration-700 [transition-timing-function:var(--ease-out-expo)] group-hover:scale-105"
                    />
                  )}
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="mb-3 flex items-center gap-2.5 text-micro text-[var(--fg-subtle)]">
                    <span className="rounded-full bg-[var(--brand-soft)] px-2.5 py-1 font-medium text-[var(--brand)]">
                      {post.category}
                    </span>
                    <span>{formatDate(post.publishedAt)}</span>
                    <span aria-hidden>·</span>
                    <span>{toFaDigits(post.readingMinutes)} دقیقه</span>
                  </div>

                  <h3 className="mb-2 clamp-2 font-display text-sm font-bold leading-7 transition-colors group-hover:text-[var(--brand)]">
                    {post.title}
                  </h3>

                  {post.excerpt && (
                    <p className="clamp-3 text-meta leading-7 text-[var(--fg-muted)]">
                      {truncate(post.excerpt, 140)}
                    </p>
                  )}
                </div>
              </Link>
            </Reveal>
          ))}
        </AutoRail>
      </div>
    </Section>
  );
}

/* -------------------------------------------------------------------------- */
/*  فراخوان پایانی                                                              */
/* -------------------------------------------------------------------------- */

export function CtaSection({ settings }: { settings: SiteSettings }) {
  return (
    <Section className="pb-0">
      <div className="shell">
        <Reveal variant="scale">
          <div className="blueprint blueprint-dense grain relative overflow-hidden rounded-2xl border border-[var(--border-brand)] bg-[var(--bg-elev-1)] px-6 py-14 text-center sm:px-12 sm:py-16">
            {/* پس‌زمینهٔ زندهٔ مسی هیرو، کم‌رنگ‌تر */}
            <AmbientBackdrop contained intensity={0.75} />

            <p className="eyebrow mb-5">کد قطعه رو ندارید؟</p>
            <h2 className="mx-auto max-w-2xl font-display text-[1.75rem] font-extrabold leading-tight sm:text-[2.25rem]">
              مدل دستگاه یا عکس پلاک رو بفرستید، پیدا کردن قطعه‌ش با ما
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-sm leading-8 text-[var(--fg-muted)]">
              یه بلبرینگ باشه یا قطعه‌های یه موتورخونهٔ کامل، می‌گیم چی می‌خوره، چند درمیاد و کی می‌رسه.
            </p>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/contact"
                className="inline-flex h-[3.25rem] items-center gap-2.5 rounded-md bg-[var(--brand)] px-8 text-sm font-medium text-[var(--fg-on-brand)] transition-all duration-300 hover:bg-[var(--brand-hover)] hover:shadow-[var(--shadow-brand)]"
              >
                ثبت درخواست استعلام
              </Link>
              <a
                href={`tel:${settings.contact.phonesRaw[0]}`}
                className="inline-flex h-[3.25rem] items-center gap-2.5 rounded-md border border-[var(--border-default)] px-7 text-sm font-medium transition-all duration-300 hover:border-[var(--border-brand)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand)]"
              >
                <span className="num">{settings.contact.phones[0]}</span>
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </Section>
  );
}
