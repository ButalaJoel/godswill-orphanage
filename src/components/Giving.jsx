import { useEffect, useId, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Heart } from 'lucide-react'
import { describeImpact, money } from '../config/site.js'
import { useInView, useSettings, prefersReducedMotion } from '../lib/hooks.jsx'

/* ------------------------------------------------------------------ frequency + amount picker */
export function AmountPicker({ amount, setAmount, frequency, setFrequency, idPrefix = 'gw' }) {
  const { tiers } = useSettings()
  const presets = tiers.map((t) => Number(t.amount))
  const isCustom = amount && !presets.includes(Number(amount))
  const [custom, setCustom] = useState(isCustom ? String(amount) : '')

  return (
    <div className="picker">
      <div className="freq" role="radiogroup" aria-label="How often">
        {[['once', 'Give once'], ['monthly', 'Monthly']].map(([v, l]) => (
          <button
            key={v} type="button" role="radio" aria-checked={frequency === v}
            className={`freq__opt ${frequency === v ? 'is-on' : ''}`}
            onClick={() => setFrequency(v)}
          >
            {frequency === v && <motion.span layoutId={`${idPrefix}-freq-pill`} className="freq__pill" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
            <span className="freq__label">{l}</span>
          </button>
        ))}
      </div>
      <div className="amounts" role="radiogroup" aria-label="Amount in US dollars">
        {presets.map((p) => (
          <button
            key={p} type="button" role="radio" aria-checked={Number(amount) === p && !custom}
            className={`amount ${Number(amount) === p && !custom ? 'is-on' : ''}`}
            onClick={() => { setCustom(''); setAmount(p) }}
          >
            {money(p)}
          </button>
        ))}
        <label className={`amount amount--custom ${custom ? 'is-on' : ''}`}>
          <span aria-hidden="true">$</span>
          <span className="sr-only">Other amount</span>
          <input
            inputMode="decimal" placeholder="Other" value={custom}
            onChange={(e) => {
              const v = e.target.value.replace(/[^\d.]/g, '').slice(0, 7)
              setCustom(v); setAmount(v ? Number(v) : '')
            }}
          />
        </label>
      </div>
    </div>
  )
}

export function ImpactLine({ amount, frequency }) {
  const { tiers } = useSettings()
  const text = describeImpact(amount, tiers)
  return (
    <div className="impact-line" aria-live="polite">
      <AnimatePresence mode="wait" initial={false}>
        <motion.p
          key={text + frequency}
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.22 }}
        >
          {amount ? <><strong>{money(amount)}{frequency === 'monthly' ? '/month' : ''}</strong> gives {text.charAt(0).toLowerCase() + text.slice(1)}{frequency === 'monthly' ? ', every month' : ''}.</> : text}
        </motion.p>
      </AnimatePresence>
    </div>
  )
}

/* ------------------------------------------------------------------ hero / sidebar widget */
export function GiveWidget({ campaign, title = 'Give a child a future', defaultAmount = 38, defaultFrequency = 'monthly', idPrefix = 'gw' }) {
  const [amount, setAmount] = useState(defaultAmount)
  const [frequency, setFrequency] = useState(defaultFrequency)
  const nav = useNavigate()
  const go = (e) => {
    e.preventDefault()
    const q = new URLSearchParams({ amount: String(amount || ''), frequency })
    if (campaign) q.set('campaign', campaign)
    nav(`/donate?${q}`)
  }
  return (
    <form className="give-widget" onSubmit={go}>
      <h2 className="give-widget__title">{title}</h2>
      <AmountPicker {...{ amount, setAmount, frequency, setFrequency, idPrefix }} />
      <ImpactLine amount={amount} frequency={frequency} />
      <button className="btn btn--give btn--lg btn--block" disabled={!amount || amount < 1}>
        <Heart className="heart" size={22} fill="currentColor" aria-hidden="true" />
        {amount ? `Donate ${money(amount)}${frequency === 'monthly' ? ' monthly' : ''}` : 'Choose an amount'}
      </button>
      <p className="give-widget__secure">Pay by card, PayPal or Mobile Money. Secure checkout.</p>
    </form>
  )
}

/* ------------------------------------------------------------------ progress */
export function ProgressBar({ raised = 0, goal, label }) {
  const [ref, inView] = useInView({ threshold: 0.4 })
  const pct = goal ? Math.min(100, Math.round((raised / goal) * 100)) : 0
  return (
    <div className="progress" ref={ref}>
      <div className="progress__nums">
        <span><strong>{money(raised)}</strong> raised</span>
        {goal ? <span>of {money(goal)}</span> : null}
      </div>
      {goal ? (
        <div className="progress__track" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label || 'Appeal progress'}>
          <div className="progress__fill" style={{ width: inView ? `${Math.max(pct, 2)}%` : '0%' }} />
        </div>
      ) : null}
    </div>
  )
}

function CowIcon({ fill = 0 }) {
  const id = 'cow' + useId().replace(/:/g, '')
  const shape = (
    <path d="M9 13c0-3 2-5 5-5h17c2 0 4 1 5 3l3-2c1-1 3-1 4 0l2 2c1 1 1 2 0 3l-1 1v4c0 2-1 3-3 3h-2v6h-3v-6H18v6h-3v-6c-3 0-6-3-6-6v-1H7c-1 0-1-1 0-1h2z" />
  )
  return (
    <svg viewBox="0 0 48 32" className="cow" aria-hidden="true">
      <defs><clipPath id={id}><rect x="0" y="0" width={48 * fill} height="32" /></clipPath></defs>
      <g className="cow__empty">{shape}</g>
      <g className="cow__full" clipPath={`url(#${id})`}>{shape}<circle cx="20" cy="14" r="2.6" fill="#fff" /><circle cx="28" cy="17" r="2" fill="#fff" /></g>
    </svg>
  )
}

export function Herd({ raised = 0, unitPrice = 800, goal = 16000 }) {
  const [ref, inView] = useInView({ threshold: 0.35 })
  const total = Math.min(40, Math.max(1, Math.round(goal / unitPrice)))
  const funded = raised / unitPrice
  const [shown, setShown] = useState(0)
  useEffect(() => {
    if (!inView || prefersReducedMotion()) { if (inView) setShown(funded); return }
    let raf, start
    const dur = 1400
    const step = (t) => {
      start ??= t
      const p = Math.min(1, (t - start) / dur)
      setShown(funded * (1 - Math.pow(1 - p, 3)))
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [inView, funded])
  const whole = Math.floor(funded)
  return (
    <div className="herd" ref={ref}>
      <div className="herd__grid" role="img" aria-label={`${whole} of ${total} cows funded`}>
        {Array.from({ length: total }, (_, i) => <CowIcon key={i} fill={Math.max(0, Math.min(1, shown - i))} />)}
      </div>
      <p className="herd__caption">
        <strong>{whole} of {total} cows</strong> funded{funded % 1 > 0.01 ? ` — the next one is ${Math.round((funded % 1) * 100)}% there` : ''}.
      </p>
    </div>
  )
}

/* ------------------------------------------------------------------ counter */
// Starts at the real number (so it is in the page's HTML for search engines), then counts up when it comes into view.
export function Counter({ to, prefix = '', suffix = '', duration = 1200 }) {
  const [ref, inView] = useInView({ threshold: 0.6 })
  const [n, setN] = useState(to)
  useEffect(() => {
    if (!inView) return
    if (prefersReducedMotion()) { setN(to); return }
    let raf, start
    const step = (t) => {
      start ??= t
      const p = Math.min(1, (t - start) / duration)
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [inView, to, duration])
  return <span ref={ref}>{prefix}{n.toLocaleString()}{suffix}</span>
}
