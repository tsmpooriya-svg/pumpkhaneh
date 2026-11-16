import { useMemo, useState } from 'react'
import { ChevronLeft, SlidersHorizontal, X, SearchX } from 'lucide-react'
import clsx from 'clsx'
import { BRANDS, CATEGORIES, GROUPS, PRODUCTS, catById, fa, groupById, type Product } from './data'
import { ProductCard } from './components'
import { go, href, type Inquiry } from './store'

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[‌\s\-_/]+/g, '')

const haystack = (p: Product) => norm([p.name, p.code, p.brand, catById(p.cat)?.title ?? ''].join(' '))

type Sort = 'relevance' | 'stock' | 'name'

export function Catalog({ cat, q, inquiry, onOpen }: { cat?: string; q?: string; inquiry: Inquiry; onOpen: (p: Product) => void }) {
  const [brands, setBrands] = useState<string[]>([])
  const [stockOnly, setStockOnly] = useState(false)
  const [sort, setSort] = useState<Sort>('relevance')
  const [sheet, setSheet] = useState(false)

  const category = cat ? catById(cat) : undefined
  const group = category ? groupById(category.group) : undefined

  // products matching everything except the category, so category counts react to other filters
  const base = useMemo(() => {
    const nq = q ? norm(q) : ''
    return PRODUCTS.filter((p) => (!nq || haystack(p).includes(nq)) && (!brands.length || brands.includes(p.brand)) && (!stockOnly || p.inStock))
  }, [q, brands, stockOnly])

  const list = useMemo(() => {
    const l = base.filter((p) => !cat || p.cat === cat)
    if (sort === 'stock') return [...l].sort((a, b) => Number(b.inStock) - Number(a.inStock))
    if (sort === 'name') return [...l].sort((a, b) => a.name.localeCompare(b.name, 'fa'))
    return l
  }, [base, cat, sort])

  const brandCounts = useMemo(() => {
    const nq = q ? norm(q) : ''
    const m: Record<string, number> = {}
    PRODUCTS.filter((p) => (!cat || p.cat === cat) && (!nq || haystack(p).includes(nq)) && (!stockOnly || p.inStock)).forEach((p) => (m[p.brand] = (m[p.brand] ?? 0) + 1))
    return m
  }, [cat, q, stockOnly])

  const chips: { label: string; clear: () => void }[] = [
    ...(category ? [{ label: category.title, clear: () => go({ page: 'catalog', q }) }] : []),
    ...(q ? [{ label: `«${q}»`, clear: () => go({ page: 'catalog', cat }) }] : []),
    ...brands.map((b) => ({ label: b, clear: () => setBrands((x) => x.filter((y) => y !== b)) })),
    ...(stockOnly ? [{ label: 'فقط موجود', clear: () => setStockOnly(false) }] : []),
  ]
  const clearAll = () => {
    setBrands([])
    setStockOnly(false)
    go({ page: 'catalog' })
  }

  const filters = (
    <div className="space-y-8">
      <div>
        <p className="mb-3 text-sm font-semibold">دسته‌بندی</p>
        <a
          href={href({ page: 'catalog', q })}
          className={clsx('flex justify-between rounded px-2 py-1.5 text-sm', !cat ? 'bg-steel-soft font-semibold text-steel' : 'hover:bg-paper-2')}
        >
          همه دسته‌ها <span>{fa(base.length)}</span>
        </a>
        {GROUPS.map((g) => (
          <div key={g.id} className="mt-3">
            <p className="px-2 pb-1 text-xs font-semibold text-ink-3">{g.short}</p>
            <ul>
              {CATEGORIES.filter((c) => c.group === g.id).map((c) => {
                const count = base.filter((p) => p.cat === c.id).length
                const active = cat === c.id
                return (
                  <li key={c.id}>
                    <a
                      href={href({ page: 'catalog', cat: c.id, q })}
                      onClick={() => setSheet(false)}
                      aria-current={active ? 'page' : undefined}
                      className={clsx(
                        'flex justify-between gap-2 rounded px-2 py-1.5 text-sm transition-colors',
                        active ? 'bg-steel-soft font-semibold text-steel' : count ? 'hover:bg-paper-2' : 'text-ink-3/70',
                      )}
                    >
                      {c.title}
                      <span className="tabular-nums">{fa(count)}</span>
                    </a>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>

      <fieldset>
        <legend className="mb-3 text-sm font-semibold">برند</legend>
        <div className="space-y-1">
          {BRANDS.filter((b) => brandCounts[b]).map((b) => (
            <label key={b} className="flex cursor-pointer items-center gap-2.5 rounded px-2 py-1.5 text-sm hover:bg-paper-2">
              <input
                type="checkbox"
                className="size-4 accent-[var(--color-steel)]"
                checked={brands.includes(b)}
                onChange={(e) => setBrands((x) => (e.target.checked ? [...x, b] : x.filter((y) => y !== b)))}
              />
              <span className="flex-1">{b}</span>
              <span className="text-ink-3">{fa(brandCounts[b])}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="flex cursor-pointer items-center justify-between gap-3 rounded border border-line bg-surface px-3 py-3 text-sm">
        فقط اقلام موجود در انبار
        <input type="checkbox" role="switch" className="size-4 accent-[var(--color-steel)]" checked={stockOnly} onChange={(e) => setStockOnly(e.target.checked)} />
      </label>
    </div>
  )

  return (
    <main className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
      <nav aria-label="مسیر" className="flex items-center gap-1 text-sm text-ink-3">
        <a href="#/" className="hover:text-ink">
          خانه
        </a>
        <ChevronLeft className="size-3.5" />
        <a href={href({ page: 'catalog' })} className="hover:text-ink">
          کاتالوگ
        </a>
        {category && (
          <>
            <ChevronLeft className="size-3.5" />
            <span className="text-ink">{category.title}</span>
          </>
        )}
      </nav>

      <header className="mt-4 border-b-2 border-ink pb-5">
        <p className="text-sm text-ink-3">{group ? group.title : 'همه بخش‌ها'}</p>
        <h1 className="mt-1 font-display text-3xl font-semibold">{category ? category.title : q ? `نتایج جستجو برای «${q}»` : 'کاتالوگ محصولات'}</h1>
        {category && <p className="mt-2 text-ink-2">{category.blurb}</p>}
      </header>

      <div className="mt-6 grid gap-8 lg:grid-cols-[250px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-44 max-h-[calc(100vh-12rem)] overflow-y-auto pe-2 pb-6">{filters}</div>
        </aside>

        <section aria-label="فهرست محصولات">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink-2" aria-live="polite">
              {fa(list.length)} قلم
            </p>
            <div className="flex items-center gap-2">
              <button onClick={() => setSheet(true)} className="flex h-10 items-center gap-2 rounded-md border border-line-2 bg-surface px-3 text-sm font-medium lg:hidden">
                <SlidersHorizontal className="size-4" />
                فیلترها
              </button>
              <label className="flex items-center gap-2 text-sm">
                <span className="text-ink-3">مرتب‌سازی</span>
                <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="h-10 rounded-md border border-line-2 bg-surface px-2">
                  <option value="relevance">پیش‌فرض</option>
                  <option value="stock">اول موجودها</option>
                  <option value="name">الفبایی</option>
                </select>
              </label>
            </div>
          </div>

          {chips.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {chips.map((c) => (
                <button key={c.label} onClick={c.clear} className="flex h-8 items-center gap-1.5 rounded-full border border-line-2 bg-surface pe-2 ps-3 text-sm hover:border-danger hover:text-danger">
                  {c.label}
                  <X className="size-3.5" aria-label="حذف فیلتر" />
                </button>
              ))}
              <button onClick={clearAll} className="text-sm text-ink-3 underline underline-offset-4 hover:text-ink">
                پاک کردن همه
              </button>
            </div>
          )}

          {list.length ? (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {list.map((p) => (
                <ProductCard key={p.id} product={p} onOpen={() => onOpen(p)} onAdd={() => inquiry.add(p.id)} added={inquiry.lines[p.id] ?? 0} />
              ))}
            </div>
          ) : (
            <div className="mt-6 flex flex-col items-center rounded-card border border-dashed border-line-2 px-6 py-16 text-center">
              <SearchX className="size-10 text-line-2" />
              <p className="mt-4 font-semibold">قطعه‌ای با این مشخصات پیدا نشد</p>
              <p className="mt-1 max-w-sm text-sm text-ink-2">
                همه اقلام انبار روی سایت نیستند. فیلترها را کم کنید یا کد قطعه را تلفنی استعلام بگیرید.
              </p>
              <button onClick={clearAll} className="mt-5 h-10 rounded-md border border-line-2 bg-surface px-4 text-sm font-medium hover:border-steel">
                پاک کردن فیلترها
              </button>
            </div>
          )}
        </section>
      </div>

      {sheet && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="فیلترها">
          <div className="fade absolute inset-0 bg-ink/40" aria-hidden="true" onClick={() => setSheet(false)} />
          <div className="sheet-in-right absolute inset-y-0 right-0 flex w-full max-w-sm flex-col bg-paper">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <p className="font-display text-lg font-semibold">فیلترها</p>
              <button onClick={() => setSheet(false)} className="grid size-10 place-items-center rounded-md hover:bg-paper-2" aria-label="بستن">
                <X className="size-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{filters}</div>
            <div className="border-t border-line p-4">
              <button onClick={() => setSheet(false)} className="h-12 w-full rounded-md bg-steel font-semibold text-white">
                نمایش {fa(list.length)} قلم
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
