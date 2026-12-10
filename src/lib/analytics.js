// Google Analytics 4, loaded only after the visitor accepts analytics cookies.
// Measurement ID of the foundation's GA4 property (public by design). VITE_GA_ID in Vercel overrides it.
export const GA_ID = import.meta.env.VITE_GA_ID || 'G-MCJG992ZT5'
const KEY = 'lol-analytics-consent' // 'granted' | 'denied'

export function getConsent() {
  try { return localStorage.getItem(KEY) } catch { return null }
}

export function setConsent(value) {
  try { localStorage.setItem(KEY, value) } catch { /* storage blocked: the choice lasts this visit only */ }
  if (value === 'granted') loadAnalytics()
  if (value === 'denied' && GA_ID) window[`ga-disable-${GA_ID}`] = true
  window.dispatchEvent(new Event('lol-consent-change'))
}

export function clearConsent() {
  try { localStorage.removeItem(KEY) } catch { /* ignore */ }
  window.dispatchEvent(new Event('lol-consent-change'))
}

let loaded = false
export function loadAnalytics() {
  if (!GA_ID || loaded || typeof window === 'undefined') return
  loaded = true
  window[`ga-disable-${GA_ID}`] = false
  window.dataLayer = window.dataLayer || []
  window.gtag = function gtag() { window.dataLayer.push(arguments) }
  window.gtag('js', new Date())
  // Page views on every in-site page change are tracked by GA4 enhanced measurement (browser history events).
  window.gtag('config', GA_ID, { anonymize_ip: true })
  const s = document.createElement('script')
  s.async = true
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`
  document.head.appendChild(s)
}

// Returning visitors who already accepted.
export function startAnalyticsIfAllowed() {
  if (getConsent() === 'granted') loadAnalytics()
}
