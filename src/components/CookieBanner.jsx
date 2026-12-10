import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { GA_ID, getConsent, setConsent, startAnalyticsIfAllowed } from '../lib/analytics.js'

// Asks once whether we may use analytics cookies. Shown only in the browser, after the first render,
// so the prerendered page and the browser's first render stay identical.
export default function CookieBanner() {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!GA_ID) return
    startAnalyticsIfAllowed()
    const check = () => setOpen(!getConsent())
    check()
    window.addEventListener('lol-consent-change', check)
    return () => window.removeEventListener('lol-consent-change', check)
  }, [])
  if (!open || pathname.startsWith('/admin')) return null
  return (
    <div className="cookie" role="dialog" aria-live="polite" aria-label="Cookie choice">
      <p>
        We use Google Analytics cookies to see how people use this site, so we can improve it. Nothing is collected unless you accept.{' '}
        <Link to="/privacy#cookies">Read more</Link>
      </p>
      <div className="cookie__btns">
        <button type="button" className="btn btn--sm btn--ghost" onClick={() => setConsent('denied')}>Decline</button>
        <button type="button" className="btn btn--sm" onClick={() => setConsent('granted')}>Accept</button>
      </div>
    </div>
  )
}
