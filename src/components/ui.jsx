import { useEffect, useState } from 'react'
import { Soup, BookOpen, HeartPulse, Sprout, Users, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { submitMessage } from '../lib/api.js'

export const ICONS = { Soup, BookOpen, HeartPulse, Sprout, Users }

export function PageHero({ title, intro, image, children, tone = 'teal' }) {
  return (
    <section className={`page-hero page-hero--${tone} ${image ? 'has-image' : ''}`}>
      {image && <img className="page-hero__img" src={image} alt="" />}
      <div className="wrap page-hero__in">
        <h1>{title}</h1>
        {intro && <p className="page-hero__intro">{intro}</p>}
        {children}
      </div>
    </section>
  )
}

// Minimal markdown: ## / ### headings, paragraphs, - lists, **bold**, [links](url)
function inline(text) {
  const parts = []
  const re = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g
  let last = 0, m, k = 0
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index))
    const t = m[0]
    if (t.startsWith('**')) parts.push(<strong key={k++}>{t.slice(2, -2)}</strong>)
    else {
      const [, label, href] = t.match(/\[([^\]]+)\]\(([^)]+)\)/)
      const safe = /^(https?:|mailto:|tel:|\/)/.test(href) ? href : '#'
      parts.push(<a key={k++} href={safe}>{label}</a>)
    }
    last = m.index + t.length
  }
  if (last < text.length) parts.push(text.slice(last))
  return parts
}
export function Markdown({ source = '' }) {
  const blocks = String(source).trim().split(/\n{2,}/)
  return (
    <div className="prose">
      {blocks.map((b, i) => {
        if (b.startsWith('### ')) return <h3 key={i}>{inline(b.slice(4))}</h3>
        if (b.startsWith('## ')) {
          const [h, ...rest] = b.split('\n')
          return <div key={i}><h2>{inline(h.slice(3))}</h2>{rest.length ? <p>{inline(rest.join(' '))}</p> : null}</div>
        }
        if (/^[-*] /.test(b)) return <ul key={i}>{b.split('\n').map((l, j) => <li key={j}>{inline(l.replace(/^[-*] /, ''))}</li>)}</ul>
        return <p key={i}>{inline(b.replace(/\n/g, ' '))}</p>
      })}
    </div>
  )
}

export function Lightbox({ items, index, onClose, onIndex }) {
  useEffect(() => {
    if (index == null) return
    const k = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') onIndex((index + 1) % items.length)
      if (e.key === 'ArrowLeft') onIndex((index - 1 + items.length) % items.length)
    }
    window.addEventListener('keydown', k)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = '' }
  }, [index, items.length, onClose, onIndex])
  if (index == null) return null
  const it = items[index]
  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={it.caption || 'Photo'} onClick={onClose}>
      <button className="lightbox__btn lightbox__close" onClick={onClose} aria-label="Close"><X /></button>
      <button className="lightbox__btn lightbox__prev" onClick={(e) => { e.stopPropagation(); onIndex((index - 1 + items.length) % items.length) }} aria-label="Previous photo"><ChevronLeft /></button>
      <figure onClick={(e) => e.stopPropagation()}>
        <img src={it.url} alt={it.caption || ''} />
        {it.caption && <figcaption>{it.caption}</figcaption>}
      </figure>
      <button className="lightbox__btn lightbox__next" onClick={(e) => { e.stopPropagation(); onIndex((index + 1) % items.length) }} aria-label="Next photo"><ChevronRight /></button>
    </div>
  )
}

/* A form that posts to the messages inbox. `fields` is an array of field descriptors. */
export function MessageForm({ kind, fields, submitLabel = 'Send message', success, consent = true }) {
  const [state, setState] = useState('idle')
  const [err, setErr] = useState('')
  async function onSubmit(e) {
    e.preventDefault()
    const fd = new FormData(e.target)
    if (fd.get('website')) return
    fd.delete('website')
    const data = Object.fromEntries(fd.entries())
    setState('busy'); setErr('')
    try { await submitMessage(kind, data); setState('done'); e.target.reset() }
    catch (x) { setErr(x.message || 'Something went wrong. Try again or call us.'); setState('idle') }
  }
  if (state === 'done') return <div className="notice notice--ok" role="status">{success || 'Thank you — we’ve received your message and will reply soon.'}</div>
  return (
    <form onSubmit={onSubmit} className="msg-form">
      {err && <div className="notice notice--err" role="alert">{err}</div>}
      {fields.map((f, i) => Array.isArray(f) ? (
        <div className="form-row" key={i}>{f.map((ff) => <Field key={ff.name} {...ff} />)}</div>
      ) : <Field key={f.name} {...f} />)}
      <input className="hp-field" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      {consent && (
        <label className="check"><input type="checkbox" required name="consent" value="yes" /> <span>I agree that The Legacy of Love Global Foundation may store my details to reply to me.</span></label>
      )}
      <button className="btn btn--lg" disabled={state === 'busy'}>{state === 'busy' ? 'Sending…' : submitLabel}</button>
    </form>
  )
}

function Field({ name, label, type = 'text', required, options, hint, ...rest }) {
  const id = `f-${name}`
  return (
    <div className="field">
      <label htmlFor={id}>{label}{required ? '' : <span className="muted"> (optional)</span>}</label>
      {type === 'textarea' ? <textarea id={id} name={name} required={required} {...rest} />
        : type === 'select' ? (
          <select id={id} name={name} required={required} defaultValue="" {...rest}>
            <option value="" disabled>Choose…</option>
            {options.map((o) => <option key={o}>{o}</option>)}
          </select>
        ) : <input id={id} name={name} type={type} required={required} {...rest} />}
      {hint && <small>{hint}</small>}
    </div>
  )
}

export function Loading({ label = 'Loading' }) {
  return <div className="loading" role="status"><span className="loading__dot" /><span className="sr-only">{label}</span></div>
}

export function ErrorNote({ error }) {
  if (!error) return null
  return <div className="notice notice--err" role="alert">Couldn’t load this content: {error.message}</div>
}
