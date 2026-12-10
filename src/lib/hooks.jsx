import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { getSettings } from './api.js'
import { IMPACT_TIERS } from '../config/site.js'

// Content baked into a prerendered page at build time (see scripts/prerender.mjs). The page starts with it, so the
// first render in the browser matches the HTML that was sent, then refreshes from the database as usual.
export function preloaded(key) {
  const store = typeof window === 'undefined' ? globalThis.__LOL_DATA__ : window.__LOL_DATA__
  return store ? store[key] : undefined
}

// `initial`: data to start with (from preloaded()); without it the hook starts in the loading state.
export function useAsync(fn, deps = [], initial) {
  const [state, set] = useState(() => (initial !== undefined ? { data: initial, loading: false, error: null } : { data: null, loading: true, error: null }))
  const alive = useRef(true)
  const run = useCallback(() => {
    // Keep showing preloaded data while refreshing, instead of flashing the loading state.
    set((s) => (s.data != null ? s : { ...s, loading: true, error: null }))
    return Promise.resolve()
      .then(fn)
      .then((data) => alive.current && set({ data, loading: false, error: null }))
      // A failed refresh keeps the content already on screen; only a first load shows the error.
      .catch((error) => alive.current && set((s) => (s.data != null ? { ...s, loading: false } : { data: null, loading: false, error })))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  useEffect(() => {
    alive.current = true
    run()
    return () => { alive.current = false }
  }, [run])
  return { ...state, reload: run }
}

const SettingsCtx = createContext({ settings: null, tiers: IMPACT_TIERS, reload: () => {} })
export function SettingsProvider({ children }) {
  const { data, reload } = useAsync(getSettings, [], preloaded('settings'))
  const tiers = Array.isArray(data?.impact_tiers) && data.impact_tiers.length ? data.impact_tiers : IMPACT_TIERS
  return <SettingsCtx.Provider value={{ settings: data, tiers, reload }}>{children}</SettingsCtx.Provider>
}
export const useSettings = () => useContext(SettingsCtx)

const DEFAULT_DESCRIPTION = 'The Legacy of Love Global Foundation is a not-for-profit humanitarian organisation inspired by Christian values, caring for orphans, vulnerable children and families in Kiboga and Wakiso, Uganda. Donate, sponsor a child for $38 a month or give a dairy cow.'
function setMeta(attr, key, value) {
  let m = document.head.querySelector(`meta[${attr}="${key}"]`)
  if (!m) { m = document.createElement('meta'); m.setAttribute(attr, key); document.head.appendChild(m) }
  m.setAttribute('content', value)
}
export const pageTitle = (title) => {
  const base = 'The Legacy of Love Global Foundation'
  return title ? `${title} | ${base}` : `${base} | Orphanage and children's charity in Kiboga, Uganda`
}

// Sets each page's title, description and address for Google and for link previews.
// At build time (no window) it records them instead, so the prerender step can write them into the page's HTML.
export function useDocumentTitle(title, description, image) {
  if (typeof window === 'undefined' && globalThis.__LOL_HEAD__) {
    Object.assign(globalThis.__LOL_HEAD__, { title: pageTitle(title), description: description || DEFAULT_DESCRIPTION, image: image || null })
  }
  useEffect(() => {
    const fullTitle = pageTitle(title)
    const desc = description || DEFAULT_DESCRIPTION
    const site = (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/$/, '')
    const url = site + window.location.pathname
    document.title = fullTitle
    setMeta('name', 'description', desc)
    setMeta('property', 'og:title', fullTitle)
    setMeta('property', 'og:description', desc)
    setMeta('property', 'og:url', url)
    let link = document.head.querySelector('link[rel="canonical"]')
    if (!link) { link = document.createElement('link'); link.rel = 'canonical'; document.head.appendChild(link) }
    link.href = url
  }, [title, description])
}

export function useInView(options = { threshold: 0.3 }) {
  const ref = useRef(null)
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || inView) return
    if (!('IntersectionObserver' in window)) { setInView(true); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setInView(true); io.disconnect() } }, options)
    io.observe(el)
    return () => io.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView])
  return [ref, inView]
}

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
