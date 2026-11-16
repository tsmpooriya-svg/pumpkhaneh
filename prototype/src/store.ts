import { useCallback, useEffect, useState } from 'react'

export type Route = { page: 'home' } | { page: 'catalog'; cat?: string; q?: string }

function parse(): Route {
  const h = decodeURIComponent(window.location.hash.replace(/^#\/?/, ''))
  const [path, query = ''] = h.split('?')
  const parts = path.split('/').filter(Boolean)
  if (parts[0] === 'catalog') {
    const q = new URLSearchParams(query).get('q') ?? undefined
    return { page: 'catalog', cat: parts[1], q }
  }
  return { page: 'home' }
}

export function href(r: Route) {
  if (r.page === 'home') return '#/'
  let s = '#/catalog' + (r.cat ? '/' + r.cat : '')
  if (r.q) s += '?q=' + encodeURIComponent(r.q)
  return s
}

export function useRoute() {
  const [route, setRoute] = useState<Route>(parse)
  useEffect(() => {
    const on = () => {
      setRoute(parse())
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return route
}

export const go = (r: Route) => {
  window.location.hash = href(r).slice(1)
}

/* inquiry list: per-visitor convenience, kept in localStorage when available */
const KEY = 'inquiry-list-v1'
type Lines = Record<string, number>

function load(): Lines {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}')
  } catch {
    return {}
  }
}

export function useInquiry() {
  const [lines, setLines] = useState<Lines>(load)
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(lines))
    } catch {
      /* storage unavailable */
    }
  }, [lines])

  const add = useCallback((id: string) => setLines((l) => ({ ...l, [id]: (l[id] ?? 0) + 1 })), [])
  const setQty = useCallback(
    (id: string, q: number) =>
      setLines((l) => {
        const next = { ...l }
        if (q <= 0) delete next[id]
        else next[id] = q
        return next
      }),
    [],
  )
  const clear = useCallback(() => setLines({}), [])
  const count = Object.values(lines).reduce((a, b) => a + b, 0)
  return { lines, add, setQty, clear, count }
}
export type Inquiry = ReturnType<typeof useInquiry>
