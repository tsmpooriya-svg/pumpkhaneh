import { ArrowLeft, Phone } from 'lucide-react'
import { CATEGORIES, GROUPS, PRODUCTS, SITE, fa, productsIn } from './data'
import { HeroDrawing, PartArt } from './art'
import { SearchBox } from './components'
import { href } from './store'

const QUICK = ['مکانیکال سیل', '6203', 'پرشر سوئیچ', 'ترموستات مستغرق', 'دیافراگم', 'شیر یک‌طرفه']

export function Home() {
  let index = 0
  return (
    <main>
      {/* hero */}
      <section className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pt-16">
        <div className="rise">
          <h1 className="font-display text-[2.1rem] font-semibold leading-[1.35] text-ink sm:text-5xl sm:leading-[1.3]">
            قطعه‌ی درست برای
            <br />
            پمپ و موتورخانه‌تان
          </h1>
          <p className="mt-5 max-w-lg text-lg text-ink-2">
            بلبرینگ و مکانیکال سیل تا ترموستات، مشعل و شیرآلات آذر. هر قلم با کد فنی و جدول مشخصات، تا قبل از خرید مطمئن شوید همان قطعه‌ای است که لازم دارید.
          </p>
          <div className="mt-8 max-w-xl">
            <SearchBox size="lg" />
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
              <span className="text-ink-3">جستجوهای رایج:</span>
              {QUICK.map((q) => (
                <a key={q} href={href({ page: 'catalog', q })} className="rounded border border-line bg-surface px-2.5 py-1 text-ink-2 transition-colors hover:border-steel hover:text-steel">
                  {q}
                </a>
              ))}
            </div>
          </div>
        </div>

        <figure className="rise overflow-hidden rounded-card border border-line bg-surface [animation-delay:120ms]">
          <div className="drafting aspect-[52/46] sm:aspect-[52/44]">
            <HeroDrawing />
          </div>
          <figcaption className="grid grid-cols-2 border-t border-line text-sm sm:grid-cols-[1.4fr_1fr_1fr]">
            <div className="col-span-2 border-b border-line px-4 py-3 sm:col-span-1 sm:border-b-0 sm:border-l">
              <span className="block text-xs text-ink-3">قطعه</span>
              پروانه چدنی پمپ سانتریفیوژ
            </div>
            <div className="border-l border-line px-4 py-3">
              <span className="block text-xs text-ink-3">کد فنی</span>
              <span className="ltr font-mono text-brass">IMP-C32</span>
            </div>
            <div className="px-4 py-3">
              <span className="block text-xs text-ink-3">برند</span>
              پمپ تهران
            </div>
          </figcaption>
        </figure>
      </section>

      {/* facts */}
      <section className="border-y border-line bg-surface">
        <dl className="mx-auto grid max-w-7xl grid-cols-2 divide-line px-4 sm:px-6 md:grid-cols-4 md:divide-x md:divide-x-reverse">
          {[
            [fa(PRODUCTS.length), 'قلم در کاتالوگ'],
            [fa(CATEGORIES.length), 'دسته قطعات و تجهیزات'],
            ['پمپ تهران', 'اکثر محصولات موجود'],
            ['شیرآلات آذر', 'حیاطی، پیسوار، یک‌طرفه'],
          ].map(([a, b]) => (
            <div key={b} className="py-6 md:px-6 md:first:pr-0">
              <dt className="sr-only">{b}</dt>
              <dd className="font-display text-2xl font-semibold tabular-nums text-steel">{a}</dd>
              <dd className="text-sm text-ink-2">{b}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* catalogue index */}
      <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6" aria-labelledby="index-title">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="index-title" className="font-display text-3xl font-semibold">
              فهرست کاتالوگ
            </h2>
            <p className="mt-2 text-ink-2">دسته موردنظر را انتخاب کنید یا مستقیم کد قطعه را جستجو کنید.</p>
          </div>
          <a href={href({ page: 'catalog' })} className="flex items-center gap-1.5 font-semibold text-steel hover:underline hover:underline-offset-4">
            همه محصولات
            <ArrowLeft className="size-4" />
          </a>
        </div>

        <div className="mt-10 space-y-14">
          {GROUPS.map((g) => {
            const cats = CATEGORIES.filter((c) => c.group === g.id)
            return (
              <div key={g.id} className="grid gap-6 border-t-2 border-ink pt-5 lg:grid-cols-[240px_1fr] lg:gap-10">
                <div>
                  <h3 className="font-display text-xl font-semibold">{g.title}</h3>
                  <p className="mt-2 text-sm text-ink-2">{g.note}</p>
                </div>
                <ul className="grid gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-2 xl:grid-cols-3">
                  {cats.map((c) => {
                    index++
                    return (
                      <li key={c.id} className="bg-surface">
                        <a href={href({ page: 'catalog', cat: c.id })} className="group flex h-full items-center gap-4 p-4 transition-colors hover:bg-paper">
                          <span className="drafting grid size-16 shrink-0 place-items-center rounded border border-line bg-paper">
                            <PartArt art={c.art} className="size-11 text-steel" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-baseline gap-2">
                              <span className="font-mono text-xs text-brass">{String(index).padStart(2, '0')}</span>
                              <span className="font-semibold">{c.title}</span>
                            </span>
                            <span className="mt-0.5 block text-[13px] leading-6 text-ink-3">{c.blurb}</span>
                          </span>
                          <span className="shrink-0 text-xs text-ink-3">{fa(productsIn(c.id).length)} قلم</span>
                        </a>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )
          })}
        </div>
      </section>

      {/* brands */}
      <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6" aria-labelledby="brands-title">
        <h2 id="brands-title" className="font-display text-3xl font-semibold">
          برندهایی که موجودی ثابت دارند
        </h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            { name: 'پمپ تهران', text: 'الکتروپمپ خانگی، سیرکولاتور، پمپ طبقاتی و قطعات یدکی همین برند.', q: 'پمپ تهران', art: 'pump' as const },
            { name: 'شیرآلات آذر', text: 'شیر حیاطی، شیر پیسوار و شیر یک‌طرفه در سایزهای رایج.', q: 'آذر', art: 'valve' as const },
            { name: 'دمنده', text: 'فن‌های سانتریفیوژ، آکسیال و خانگی برای موتورخانه و تهویه.', q: 'دمنده', art: 'fan' as const },
          ].map((b, i) => (
            <a
              key={b.name}
              href={href({ page: 'catalog', q: b.q })}
              className={
                'group relative overflow-hidden rounded-card border p-6 transition-colors ' +
                (i === 0 ? 'border-steel bg-steel text-paper hover:bg-steel-2' : 'border-line bg-surface hover:border-line-2')
              }
            >
              <PartArt art={b.art} className={'absolute -left-6 -bottom-6 size-40 ' + (i === 0 ? 'text-paper/20' : 'text-steel/15')} />
              <p className="relative font-display text-2xl font-semibold">{b.name}</p>
              <p className={'relative mt-2 max-w-[18rem] text-sm leading-7 ' + (i === 0 ? 'text-paper/80' : 'text-ink-2')}>{b.text}</p>
              <span className="relative mt-6 inline-flex items-center gap-1.5 text-sm font-semibold">
                مشاهده محصولات
                <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
              </span>
            </a>
          ))}
        </div>
      </section>

      {/* how ordering works */}
      <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6" aria-labelledby="how-title">
        <div className="grid gap-10 rounded-card border border-line bg-surface p-6 sm:p-10 lg:grid-cols-[1fr_2fr]">
          <div>
            <h2 id="how-title" className="font-display text-3xl font-semibold">
              مطمئن نیستید کدام قطعه؟
            </h2>
            <p className="mt-3 text-ink-2">بیشتر تماس‌ها با «یک عکس از پلاک پمپ» شروع می‌شود. بقیه‌اش با ماست.</p>
            <a href={SITE.phoneHref} className="mt-6 inline-flex h-12 items-center gap-2 rounded-md bg-ink px-5 font-semibold text-paper transition-colors hover:bg-steel">
              <Phone className="size-4" />
              <span className="ltr font-mono">{SITE.phone}</span>
            </a>
          </div>
          <ol className="grid gap-6 sm:grid-cols-3">
            {[
              ['مدل یا عکس پلاک را بفرستید', 'از طریق تماس، پیام یا فرم لیست استعلام. کد فنی قطعه قبلی هم کافی است.'],
              ['سازگاری را چک می‌کنیم', 'قطعه معادل را از روی ابعاد و مشخصات پیدا می‌کنیم و قیمت روز را اعلام می‌کنیم.'],
              ['ارسال یا تحویل حضوری', 'اقلام موجود همان روز آماده تحویل است. اقلام سفارشی ۲ تا ۵ روز کاری.'],
            ].map(([t, d], i) => (
              <li key={t} className="border-t border-line-2 pt-4">
                <span className="font-display text-3xl font-semibold text-brass">{fa(i + 1)}</span>
                <p className="mt-2 font-semibold">{t}</p>
                <p className="mt-1 text-sm leading-7 text-ink-2">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </main>
  )
}
