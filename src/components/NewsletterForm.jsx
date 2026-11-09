import { useState } from 'react'
import { subscribe } from '../lib/api.js'

export default function NewsletterForm({ compact = false }) {
  const [email, setEmail] = useState('')
  const [state, setState] = useState('idle')
  const [err, setErr] = useState('')

  async function onSubmit(e) {
    e.preventDefault()
    if (e.target.website?.value) return // honeypot
    setState('busy'); setErr('')
    try { await subscribe(email); setState('done') }
    catch (x) { setErr(x.message || 'Could not subscribe. Try again.'); setState('idle') }
  }

  if (state === 'done') return <p className="newsletter__done" role="status">You’re subscribed. Thank you for following the children’s journey.</p>
  return (
    <form className={`newsletter ${compact ? 'newsletter--compact' : ''}`} onSubmit={onSubmit}>
      <label className="sr-only" htmlFor={compact ? 'nl-email-f' : 'nl-email'}>Email address</label>
      <input id={compact ? 'nl-email-f' : 'nl-email'} className="input" type="email" required placeholder="Your email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input className="hp-field" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <button className="btn" disabled={state === 'busy'}>{state === 'busy' ? 'Subscribing…' : 'Subscribe'}</button>
      {err && <p className="form-err" role="alert">{err}</p>}
    </form>
  )
}
