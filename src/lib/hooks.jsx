import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { getSettings } from './api.js'
import { IMPACT_TIERS } from '../config/site.js'

export function useAsync(fn, deps = []) {
  const [state, set] = useState({ data: null, loading: true, error: null })
  const alive = useRef(true)
  const run = useCallback(() => {
    set((s) => ({ ...s, loading: true, error: null }))
    return Promise.resolve()
      .then(fn)
      .then((data) => alive.current && set({ data, loading: false, error: null }))
      .catch((error) => alive.current && set({ data: null, loading: false, error }))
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
  const { data, reload } = useAsync(getSettings, [])
  const tiers = Array.isArray(data?.impact_tiers) && data.impact_tiers.length ? data.impact_tiers : IMPACT_TIERS
  return <SettingsCtx.Provider value={{ settings: data, tiers, reload }}>{children}</SettingsCtx.Provider>
}
export const useSettings = () => useContext(SettingsCtx)

export function useDocumentTitle(title, description) {
  useEffect(() => {
    const base = 'The Legacy of Love Global Foundation'
    document.title = title ? `${title} | ${base}` : `${base} — Kiboga, Uganda`
    if (description) {
      let m = document.querySelector('meta[name="description"]')
      if (m) m.setAttribute('content', description)
    }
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
