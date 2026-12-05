import { Reveal } from "@/components/motion/reveal";
import { DiagnosisBeams } from "@/components/site/home/diagnosis-beams";
import { ExplodedPump3D } from "@/components/site/home/exploded-pump-3d";
import { Hero } from "@/components/site/home/hero";
import { PressureDial } from "@/components/site/home/pressure-dial";
import { PumpShowcase } from "@/components/site/home/pump-showcase";
import {
  AdvantagesSection,
  BrandsSection,
  CategoriesSection,
  CtaSection,
  NewsSection,
  ProcessSection,
  ProjectsSection,
} from "@/components/site/home/sections";
import { ProductCard } from "@/components/site/product-card";
import { Section, SectionHeading } from "@/components/site/section";
import { AmbientBackdrop } from "@/components/ui/ambient-backdrop";
import { cn, toFaDigits } from "@/lib/utils";
import { getBrands, getCategoryTree, getFeaturedProducts, getPumpShowcase } from "@/modules/catalog/queries";
import { getProjects, getPublishedPosts } from "@/modules/content/queries";
import { getSiteSettings } from "@/modules/settings/queries";
import { listSolutionSummaries } from "@/modules/solutions/queries";

/** صفحه اصلی هر ساعت به‌صورت ایستا بازتولید می‌شود */
export const revalidate = 3600;

export default async function HomePage() {
  const [categories, featured, brands, projects, news, solutionSummaries, settings, pumpTypes] = await Promise.all([
    getCategoryTree(),
    getFeaturedProducts(5),
    getBrands(),
    getProjects(3),
    getPublishedPosts({ pageSize: 3 }),
    listSolutionSummaries(),
    getSiteSettings(),
    getPumpShowcase(),
  ]);
  const pumpTotal = pumpTypes.reduce((sum, t) => sum + t.productCount, 0);

  // دسته‌های برگ با تعداد کالا، برای نمای انفجاری و عیب‌یاب
  const leaves = categories.flatMap((g) => g.children);
  const leaf = Object.fromEntries(leaves.map((c) => [c.slug, c]));

  const symptoms = solutionSummaries.map((s) => ({
    slug: s.solution.slug,
    name: s.solution.name,
    question: s.solution.question,
    parts: s.solution.categorySlugs.filter((slug) => leaf[slug]),
  }));
  const diagParts = [...new Set(symptoms.flatMap((s) => s.parts))].map((slug) => ({
    slug,
    name: leaf[slug]!.name,
    icon: leaf[slug]!.icon,
    count: leaf[slug]!.productCount,
  }));

  return (
    <>
      <Hero categories={categories} settings={settings} />

      <ExplodedPump3D
        parts={leaves.map((c) => ({ slug: c.slug, name: c.name, count: c.productCount }))}
      />

      {featured.length > 0 && (
        // بلافاصله بعد از نمای انفجاری: بی‌خط جداکننده و با فاصلهٔ بالای کمتر، چون لبهٔ
        // پایین صحنه خودش در پس‌زمینه محو می‌شود
        <Section className="pt-4 sm:pt-8 lg:pt-10">
          <div className="shell">
            <SectionHeading
              eyebrow="پرفروش‌ترین‌ها"
              title="قطعه‌هایی که بیشتر از همه می‌برن"
              description="از هر دسته، همونی که بیشتر سراغش رو می‌گیرن."
              action={{ label: "همه محصولات", href: "/products" }}
            />

            {/*
              ویترین رتبه‌دار: پنج تا در یک ردیف، اولی کمی پهن‌تر؛ همه با شمارهٔ رتبه.
              روی موبایل ردیف افقی که ورق می‌خورد؛ کارت بعدی کمی پیداست تا معلوم باشد
              ادامه دارد.
            */}
            <div className="no-scrollbar -mx-[var(--gutter)] flex snap-x snap-mandatory gap-3 overflow-x-auto px-[var(--gutter)] scroll-px-[var(--gutter)] pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-[1.45fr_repeat(4,minmax(0,1fr))]">
              {featured.map((product, index) => (
                <Reveal
                  key={product.id}
                  delay={index * 60}
                  className={cn(
                    "w-[72%] shrink-0 snap-start sm:w-auto",
                    index === 0 && "w-[84%] sm:col-span-2 lg:col-span-1",
                  )}
                >
                  <ProductCard product={product} rank={index + 1} spotlight={index === 0} />
                </Reveal>
              ))}
            </div>
          </div>
        </Section>
      )}

      <CategoriesSection categories={categories} />

      {/* ورود از مسیر «مسئله»: علامت را انتخاب کنید، قطعه‌های احتمالی روشن می‌شوند.
          پس‌زمینهٔ هیرو با حالت «فولادی»: مسی با یک رگهٔ آبی‌خاکستری، آرام‌تر */}
      <Section className="isolate overflow-clip border-t border-[var(--border-hairline)]">
        <AmbientBackdrop
          contained
          variant="steel"
          intensity={0.85}
          className="[mask-image:radial-gradient(120%_80%_at_50%_45%,#000_35%,transparent_80%)]"
        />
        <div className="shell">
          <SectionHeading
            eyebrow="عیب‌یاب"
            title="اسم قطعه رو نمی‌دونید؟ از علامتش شروع کنید"
            description="روی علامتی که می‌بینید یا صدایی که می‌شنوید بزنید؛ قطعه‌هایی که معمولاً مقصرن روشن می‌شن."
            action={{ label: "همه راهنماها", href: "/solutions" }}
          />
          <DiagnosisBeams symptoms={symptoms} parts={diagParts} />
        </div>
      </Section>

      {pumpTypes.length > 0 && (
        <Section className="border-t border-[var(--border-hairline)] bg-[var(--bg-elev-1)]">
          <div className="shell">
            <SectionHeading
              eyebrow="پمپ آب"
              title={`${toFaDigits(pumpTotal)} پمپ، از کف‌کش تا طبقاتی`}
              description="نوع پمپ رو انتخاب کنید؛ برندها، بازهٔ توان و چندتا از مدل‌هاش همین‌جا معلومه."
              action={{ label: "همه پمپ‌ها", href: "/products?category=pumps" }}
            />
            <PumpShowcase types={pumpTypes} />
          </div>
        </Section>
      )}

      <Section className="border-t border-[var(--border-hairline)]">
        <div className="shell">
          <SectionHeading
            eyebrow="ابزار"
            title="منبع و پرشر سوئیچ برای ساختمون شما"
            description="تعداد طبقه و واحد رو بدید؛ رنج پرشر سوئیچ، باد منبع و حجم منبع رو تقریبی پیشنهاد می‌دیم."
          />
          <PressureDial />
        </div>
      </Section>

      <AdvantagesSection />
      <ProcessSection />
      <BrandsSection brands={brands} />
      <ProjectsSection projects={projects} />
      <NewsSection posts={news.items} />
      <CtaSection settings={settings} />
    </>
  );
}
