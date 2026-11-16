import { useEffect, useRef, useState } from 'react'
import { ChevronDown, ClipboardList, Menu, Minus, Phone, Plus, Search, Trash2, X, Check, Clock, MapPin } from 'lucide-react'
import clsx from 'clsx'
import { CATEGORIES, GROUPS, PRODUCTS, SITE, catById, fa, groupById, productsIn, type Product } from './data'
import { PartArt } from './art'
import { go, href, type Inquiry } from './store'

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <a href="#/" className="flex items-center gap-2.5" aria-label={SITE.name}>
      <span className={clsx('grid size-10 place-items-center rounded-md', light ? 'bg-paper text-steel' : 'bg-steel text-paper')}>
        <PartArt art="impeller" className="size-7" />
      </span>
      <span className="leading-tight">
        <span className={clsx('block font-display text-lg font-semibold', light ? 'text-paper' : 'text-ink')}>{SITE.name}</span>
        <span className={clsx('block text-xs', light ? 'text-paper/70' : 'text-ink-3')}>{SITE.tagline}</span>
      </span>
    </a>
  )
}

export function SearchBox({ initial = '', size = 'md' }: { initial?: string; size?: 'md' | 'lg' }) {
  const [q, setQ] = useState(initial)
  useEffect(() => setQ(initial), [initial])
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault()
        go({ page: 'catalog', q: q.trim() || undefined })
      }}
      className={clsx(
        'flex w-full items-center rounded-md border border-line-2 bg-surface transition-colors focus-within:border-steel',
        size === 'lg' ? 'h-14' : 'h-11',
      )}
    >
      <label htmlFor={`search-${size}`} className="sr-only">
        جستجوی قطعه
      </label>
      <input
        id={`search-${size}`}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="نام قطعه یا کد فنی، مثلاً 6203 یا مکانیکال سیل"
        className={clsx('h-full min-w-0 flex-1 rounded bg-transparent px-4 placeholder:text-ink-3 focus-visible:outline-offset-[-2px]', size === 'lg' && 'text-lg')}
      />
      <button
        type="submit"
        className={clsx(
          'm-1 flex h-[calc(100%-8px)] items-center gap-2 rounded bg-steel px-4 font-medium text-white transition-colors hover:bg-steel-2',
        )}
      >
        <Search className="size-4" />
        <span className={clsx(size === 'md' && 'sr-only sm:not-sr-only')}>جستجو</span>
      </button>
    </form>
  )
}

function MegaMenu({ onNavigate }: { onNavigate?: () => void }) {
  const [open, setOpen] = useState<string | null>(null)
  const timer = useRef<number>(0)
  const show = (id: string | null) => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setOpen(id), id ? 60 : 140)
  }
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null)
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [])

  return (
    <nav aria-label="دسته‌بندی محصولات" className="relative hidden lg:block" onMouseLeave={() => show(null)}>
      <ul className="flex items-center gap-1">
        {GROUPS.map((g) => {
          const cats = CATEGORIES.filter((c) => c.group === g.id)
          const isOpen = open === g.id
          return (
            <li key={g.id} onMouseEnter={() => show(g.id)}>
              <button
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? null : g.id)}
                className={clsx(
                  'flex h-11 items-center gap-1 rounded px-3 text-[15px] font-medium transition-colors',
                  isOpen ? 'bg-steel-soft text-steel' : 'text-ink-2 hover:text-ink',
                )}
              >
                {g.short}
                {cats.length > 1 && <ChevronDown className={clsx('size-4 transition-transform', isOpen && 'rotate-180')} />}
              </button>
              {isOpen && (
                <div className="fade absolute inset-x-0 top-full z-40 pt-2">
                  <div className="grid grid-cols-[1fr_2fr] overflow-hidden rounded-card border border-line bg-surface shadow-[0_18px_40px_-20px_rgb(21_25_31/0.35)]">
                    <div className="drafting border-l border-line bg-paper p-6">
                      <p className="font-display text-xl font-semibold">{g.title}</p>
                      <p className="mt-2 text-sm text-ink-2">{g.note}</p>
                      <a
                        href={href({ page: 'catalog', cat: cats.length === 1 ? cats[0].id : undefined })}
                        onClick={() => {
                          setOpen(null)
                          onNavigate?.()
                        }}
                        className="mt-5 inline-block text-sm font-semibold text-steel underline-offset-4 hover:underline"
                      >
                        همه محصولات این بخش
                      </a>
                    </div>
                    <ul className="grid grid-cols-2 gap-1 p-3 xl:grid-cols-3">
                      {cats.map((c) => (
                        <li key={c.id}>
                          <a
                            href={href({ page: 'catalog', cat: c.id })}
                            onClick={() => setOpen(null)}
                            className="flex items-center gap-3 rounded p-2.5 transition-colors hover:bg-paper"
                          >
                            <PartArt art={c.art} className="size-10 shrink-0 text-steel" />
                            <span>
                              <span className="block text-[15px] font-semibold">{c.title}</span>
                              <span className="block text-xs text-ink-3">{fa(productsIn(c.id).length)} قلم</span>
                            </span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

export function Header({ inquiry, onOpenInquiry, query }: { inquiry: Inquiry; onOpenInquiry: () => void; query?: string }) {
  const [menu, setMenu] = useState(false)
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur">
      <div className="hidden bg-ink text-paper/80 md:block">
        <div className="mx-auto flex h-9 max-w-7xl items-center justify-between px-4 text-[13px] sm:px-6">
          <span className="flex items-center gap-2">
            <Clock className="size-3.5" />
            {SITE.hours}
          </span>
          <a href={SITE.phoneHref} className="flex items-center gap-2 hover:text-white">
            <Phone className="size-3.5" />
            مشاوره و استعلام: <span className="ltr font-mono">{SITE.phone}</span>
          </a>
        </div>
      </div>

      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:gap-6 sm:px-6">
        <button onClick={() => setMenu(true)} className="grid size-11 place-items-center rounded-md border border-line lg:hidden" aria-label="باز کردن منو">
          <Menu className="size-5" />
        </button>
        <Logo />
        <div className="mx-auto hidden max-w-xl flex-1 md:block">
          <SearchBox initial={query} />
        </div>
        <button
          onClick={onOpenInquiry}
          className="relative ms-auto flex h-11 items-center gap-2 rounded-md border border-line-2 bg-surface px-3 font-medium transition-colors hover:border-steel md:ms-0"
        >
          <ClipboardList className="size-5 text-steel" />
          <span className="hidden sm:inline">لیست استعلام</span>
          {inquiry.count > 0 && (
            <span className="grid h-6 min-w-6 place-items-center rounded-full bg-brass px-1.5 text-xs font-semibold text-white">{fa(inquiry.count)}</span>
          )}
        </button>
      </div>

      <div className="mx-auto max-w-7xl px-4 pb-3 md:hidden">
        <SearchBox initial={query} />
      </div>
      <div className="mx-auto max-w-7xl px-6 pb-2">
        <MegaMenu />
      </div>

      {menu && <MobileMenu onClose={() => setMenu(false)} />}
    </header>
  )
}

function Sheet({ side, onClose, label, children }: { side: 'start' | 'end'; onClose: () => void; label: string; children: React.ReactNode }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', esc)
      document.body.style.overflow = ''
    }
  }, [onClose])
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={label}>
      <div className="fade absolute inset-0 bg-ink/40" aria-hidden="true" onClick={onClose} />
      <div
        className={clsx(
          'absolute inset-y-0 flex w-full max-w-md flex-col bg-paper shadow-2xl',
          side === 'start' ? 'sheet-in-right right-0' : 'sheet-in left-0',
        )}
      >
        {children}
      </div>
    </div>
  )
}

function SheetHead({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="flex items-center justify-between border-b border-line px-5 py-4">
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      <button onClick={onClose} className="grid size-10 place-items-center rounded-md hover:bg-paper-2" aria-label="بستن">
        <X className="size-5" />
      </button>
    </div>
  )
}

function MobileMenu({ onClose }: { onClose: () => void }) {
  return (
    <Sheet side="start" onClose={onClose} label="منو">
      <SheetHead title="دسته‌بندی‌ها" onClose={onClose} />
      <div className="flex-1 overflow-y-auto p-3">
        {GROUPS.map((g) => (
          <details key={g.id} className="group border-b border-line" open={g.id === 'pump-parts'}>
            <summary className="flex cursor-pointer list-none items-center justify-between px-2 py-3.5 font-semibold">
              {g.title}
              <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
            </summary>
            <ul className="pb-3">
              {CATEGORIES.filter((c) => c.group === g.id).map((c) => (
                <li key={c.id}>
                  <a href={href({ page: 'catalog', cat: c.id })} onClick={onClose} className="flex items-center gap-3 rounded px-2 py-2 hover:bg-paper-2">
                    <PartArt art={c.art} className="size-8 text-steel" />
                    {c.title}
                  </a>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>
      <a href={SITE.phoneHref} className="m-4 flex h-12 items-center justify-center gap-2 rounded-md bg-steel font-semibold text-white">
        <Phone className="size-4" />
        تماس: <span className="ltr font-mono">{SITE.phone}</span>
      </a>
    </Sheet>
  )
}

export function StockTag({ inStock }: { inStock: boolean }) {
  return inStock ? (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ok">
      <span className="size-1.5 rounded-full bg-ok" />
      موجود در انبار
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-3">
      <span className="size-1.5 rounded-full bg-ink-3" />
      سفارشی، تأمین ۲ تا ۵ روز
    </span>
  )
}

export function ProductCard({ product, onOpen, onAdd, added }: { product: Product; onOpen: () => void; onAdd: () => void; added: number }) {
  const cat = catById(product.cat)!
  return (
    <article className="group flex flex-col overflow-hidden rounded-card border border-line bg-surface transition-[border-color,box-shadow] hover:border-line-2 hover:shadow-[0_12px_30px_-18px_rgb(21_25_31/0.4)]">
      <button onClick={onOpen} className="drafting relative block aspect-[4/3] border-b border-line bg-paper text-start" aria-label={`جزئیات ${product.name}`}>
        <PartArt art={cat.art} className="absolute inset-0 m-auto size-[62%] text-steel" />
        <span className="ltr absolute bottom-2.5 left-3 font-mono text-xs text-brass">{product.code}</span>
      </button>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs text-ink-3">
          {cat.title} · {product.brand}
        </p>
        <h3 className="mt-1 font-semibold leading-snug">
          <button onClick={onOpen} className="text-start hover:text-steel">
            {product.name}
          </button>
        </h3>
        <dl className="mt-3 space-y-1 text-[13px]">
          {product.specs.slice(0, 2).map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3 border-b border-dashed border-line pb-1">
              <dt className="text-ink-3">{k}</dt>
              <dd className="font-medium">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          <StockTag inStock={product.inStock} />
          <button
            onClick={onAdd}
            className={clsx(
              'flex h-9 items-center gap-1.5 rounded border px-3 text-sm font-medium transition-colors',
              added ? 'border-steel bg-steel-soft text-steel' : 'border-line-2 hover:border-steel hover:text-steel',
            )}
          >
            {added ? <Check className="size-4" /> : <Plus className="size-4" />}
            {added ? `در لیست (${fa(added)})` : 'استعلام'}
          </button>
        </div>
      </div>
    </article>
  )
}

export function ProductSheet({ product, onClose, inquiry }: { product: Product; onClose: () => void; inquiry: Inquiry }) {
  const cat = catById(product.cat)!
  const group = groupById(cat.group)
  const related = PRODUCTS.filter((p) => p.cat === product.cat && p.id !== product.id).slice(0, 3)
  const qty = inquiry.lines[product.id] ?? 0
  return (
    <Sheet side="end" onClose={onClose} label={product.name}>
      <SheetHead title="مشخصات قطعه" onClose={onClose} />
      <div className="flex-1 overflow-y-auto">
        <div className="drafting relative aspect-[16/10] border-b border-line">
          <PartArt art={cat.art} className="absolute inset-0 m-auto size-[60%] text-steel" />
          <span className="ltr absolute bottom-3 left-4 font-mono text-sm text-brass">{product.code}</span>
        </div>
        <div className="p-5">
          <p className="text-sm text-ink-3">
            {group.short} / {cat.title}
          </p>
          <h3 className="mt-1 font-display text-xl font-semibold leading-snug">{product.name}</h3>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <span>
              برند: <b className="font-semibold">{product.brand}</b>
            </span>
            <StockTag inStock={product.inStock} />
          </div>

          <table className="mt-5 w-full text-sm">
            <caption className="mb-2 text-start text-xs font-semibold text-ink-3">جدول مشخصات</caption>
            <tbody>
              <tr className="border-y border-line">
                <th className="w-2/5 bg-paper-2/60 px-3 py-2 text-start font-medium text-ink-2">کد فنی</th>
                <td className="ltr px-3 py-2 text-end font-mono">{product.code}</td>
              </tr>
              {product.specs.map(([k, v]) => (
                <tr key={k} className="border-b border-line">
                  <th className="bg-paper-2/60 px-3 py-2 text-start font-medium text-ink-2">{k}</th>
                  <td className="px-3 py-2">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <p className="mt-4 rounded border border-brass/30 bg-brass-soft px-3 py-2.5 text-sm text-ink-2">
            قیمت این قلم با توجه به نوسان بازار، به‌صورت استعلامی اعلام می‌شود. اگر از سازگاری قطعه مطمئن نیستید، مدل پمپ یا عکس پلاک را همراه استعلام بفرستید.
          </p>

          {related.length > 0 && (
            <div className="mt-6">
              <p className="text-sm font-semibold">اقلام مشابه</p>
              <ul className="mt-2 divide-y divide-line rounded border border-line bg-surface">
                {related.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
                    <span className="min-w-0 truncate">{r.name}</span>
                    <span className="ltr shrink-0 font-mono text-xs text-ink-3">{r.code}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
      <div className="flex items-center gap-3 border-t border-line bg-surface p-4">
        {qty > 0 ? <QtyStepper value={qty} onChange={(v) => inquiry.setQty(product.id, v)} /> : null}
        <button
          onClick={() => inquiry.add(product.id)}
          className="flex h-12 flex-1 items-center justify-center gap-2 rounded-md bg-steel font-semibold text-white transition-colors hover:bg-steel-2"
        >
          <Plus className="size-4" />
          {qty > 0 ? 'یکی دیگر به لیست' : 'افزودن به لیست استعلام'}
        </button>
      </div>
    </Sheet>
  )
}

function QtyStepper({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex h-10 items-center rounded-md border border-line-2 bg-surface">
      <button onClick={() => onChange(value + 1)} className="grid size-10 place-items-center" aria-label="افزایش تعداد">
        <Plus className="size-4" />
      </button>
      <span className="w-8 text-center font-semibold" aria-live="polite">
        {fa(value)}
      </span>
      <button onClick={() => onChange(value - 1)} className="grid size-10 place-items-center" aria-label="کاهش تعداد">
        {value === 1 ? <Trash2 className="size-4 text-danger" /> : <Minus className="size-4" />}
      </button>
    </div>
  )
}

export function InquirySheet({ inquiry, onClose }: { inquiry: Inquiry; onClose: () => void }) {
  const [sent, setSent] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const items = Object.entries(inquiry.lines)
    .map(([id, qty]) => ({ p: PRODUCTS.find((x) => x.id === id), qty }))
    .filter((x): x is { p: Product; qty: number } => !!x.p)

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const name = String(f.get('name') || '').trim()
    const phone = String(f.get('phone') || '').replace(/[\s-]/g, '')
    const err: Record<string, string> = {}
    if (!name) err.name = 'نام را وارد کنید'
    if (!/^(\+98|0)?9\d{9}$/.test(toLatin(phone))) err.phone = 'شماره موبایل معتبر نیست، مثلاً ۰۹۱۲۳۴۵۶۷۸۹'
    setErrors(err)
    if (Object.keys(err).length) return
    // TODO: connect to the backend / SMS panel. For now the request is confirmed locally.
    setSent(true)
    inquiry.clear()
  }

  return (
    <Sheet side="end" onClose={onClose} label="لیست استعلام">
      <SheetHead title="لیست استعلام قیمت" onClose={onClose} />
      {sent ? (
        <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-ok/10 text-ok">
            <Check className="size-7" />
          </span>
          <p className="mt-4 font-display text-lg font-semibold">درخواست ثبت شد</p>
          <p className="mt-2 text-sm text-ink-2">همکاران ما در ساعات کاری با شما تماس می‌گیرند و قیمت و زمان تحویل را اعلام می‌کنند.</p>
          <button onClick={onClose} className="mt-6 h-11 rounded-md border border-line-2 px-5 font-medium hover:border-steel">
            بازگشت به فروشگاه
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
          <ClipboardList className="size-10 text-line-2" />
          <p className="mt-4 font-semibold">لیست استعلام خالی است</p>
          <p className="mt-1 text-sm text-ink-2">روی «استعلام» کنار هر قطعه بزنید تا به این لیست اضافه شود. قیمت همه اقلام را یک‌جا اعلام می‌کنیم.</p>
          <a href={href({ page: 'catalog' })} onClick={onClose} className="mt-6 inline-flex h-11 items-center rounded-md bg-steel px-5 font-medium text-white">
            رفتن به کاتالوگ
          </a>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="flex flex-1 flex-col overflow-hidden">
          <ul className="flex-1 divide-y divide-line overflow-y-auto">
            {items.map(({ p, qty }) => (
              <li key={p.id} className="flex items-center gap-3 px-5 py-3">
                <span className="drafting grid size-14 shrink-0 place-items-center rounded border border-line">
                  <PartArt art={catById(p.cat)!.art} className="size-10 text-steel" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{p.name}</span>
                  <span className="ltr block text-end font-mono text-xs text-ink-3">{p.code}</span>
                </span>
                <QtyStepper value={qty} onChange={(v) => inquiry.setQty(p.id, v)} />
              </li>
            ))}
          </ul>
          <div className="space-y-3 border-t border-line bg-surface p-5">
            <Field name="name" label="نام و نام خانوادگی" error={errors.name} autoComplete="name" />
            <Field name="phone" label="شماره موبایل" error={errors.phone} inputMode="tel" autoComplete="tel" ltr />
            <Field name="note" label="توضیحات (اختیاری)" hint="مدل پمپ، سایز یا هر نکته‌ای که به تشخیص قطعه کمک کند" />
            <button type="submit" className="h-12 w-full rounded-md bg-steel font-semibold text-white transition-colors hover:bg-steel-2">
              ارسال درخواست برای {fa(items.length)} قلم
            </button>
          </div>
        </form>
      )}
    </Sheet>
  )
}

const toLatin = (s: string) => s.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))

function Field({
  name,
  label,
  error,
  hint,
  ltr,
  ...rest
}: { name: string; label: string; error?: string; hint?: string; ltr?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = `f-${name}`
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        name={name}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-e` : hint ? `${id}-h` : undefined}
        className={clsx(
          'h-11 w-full rounded-md border bg-paper px-3 transition-colors focus:border-steel',
          error ? 'border-danger' : 'border-line-2',
          ltr && 'text-left [direction:ltr]',
        )}
        {...rest}
      />
      {error ? (
        <p id={`${id}-e`} className="mt-1 text-xs text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-h`} className="mt-1 text-xs text-ink-3">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export function Footer() {
  return (
    <footer className="mt-24 bg-ink text-paper/75">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.3fr_1fr_1fr_1fr]">
        <div>
          <Logo light />
          <p className="mt-4 max-w-xs text-sm leading-7">
            تأمین قطعات یدکی پمپ، کنترل‌های تأسیساتی، شیرآلات و لوازم موتورخانه برای تأسیسات‌کاران، ساختمان‌ها و مصرف‌کننده‌های خانگی.
          </p>
        </div>
        {GROUPS.slice(0, 3).map((g) => (
          <div key={g.id}>
            <p className="font-semibold text-paper">{g.short}</p>
            <ul className="mt-3 space-y-2 text-sm">
              {CATEGORIES.filter((c) => c.group === g.id)
                .slice(0, 6)
                .map((c) => (
                  <li key={c.id}>
                    <a href={href({ page: 'catalog', cat: c.id })} className="hover:text-white">
                      {c.title}
                    </a>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-paper/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-5 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span className="flex items-center gap-2">
            <MapPin className="size-4" />
            {SITE.address}
          </span>
          <a href={SITE.phoneHref} className="flex items-center gap-2 hover:text-white">
            <Phone className="size-4" />
            <span className="ltr font-mono">{SITE.phone}</span>
          </a>
        </div>
      </div>
    </footer>
  )
}
