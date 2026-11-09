// Shared dashboard building blocks: drawer editor, field types, image upload, CSV, toasts.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { X, Upload, Trash2, Loader2 } from 'lucide-react'
import { uploadFile } from '../lib/api.js'

/* ---------------------------------------------------------------- toasts */
const ToastCtx = createContext(() => {})
export function ToastProvider({ children }) {
  const [items, setItems] = useState([])
  const push = useCallback((text, tone = 'ok') => {
    const id = Math.random()
    setItems((x) => [...x, { id, text, tone }])
    setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), 3200)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((t) => <div key={t.id} className={`toast toast--${t.tone}`}>{t.text}</div>)}
      </div>
    </ToastCtx.Provider>
  )
}
export const useToast = () => useContext(ToastCtx)

/* ---------------------------------------------------------------- helpers */
export const slugify = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80)
export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—')
export const fmtDateTime = (d) => (d ? new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—')

export function downloadCSV(filename, rows, columns) {
  const esc = (v) => {
    const s = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const head = columns.map((c) => esc(c.label)).join(',')
  const body = rows.map((r) => columns.map((c) => esc(typeof c.get === 'function' ? c.get(r) : r[c.key])).join(',')).join('\n')
  const blob = new Blob([`${head}\n${body}`], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  a.click()
  URL.revokeObjectURL(a.href)
}

/* ---------------------------------------------------------------- image upload */
export function ImageField({ label, value, onChange, hint, folder }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const input = useRef()
  async function pick(e) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if (!f.type.startsWith('image/')) return setErr('Choose an image file (JPG, PNG or WebP).')
    setBusy(true); setErr('')
    try { onChange(await uploadFile(await shrink(f), folder)) } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  return (
    <div className="field">
      <span>{label}</span>
      <div className="img-field">
        {value ? <img src={value} alt="" /> : <div className="img-field__empty">No image</div>}
        <div className="img-field__actions">
          <button type="button" className="btn btn--sm" onClick={() => input.current.click()} disabled={busy}>
            {busy ? <Loader2 className="spin" size={16} /> : <Upload size={16} />} {value ? 'Replace' : 'Upload'}
          </button>
          {value && <button type="button" className="btn btn--sm btn--ghost" onClick={() => onChange('')}>Remove</button>}
        </div>
        <input ref={input} type="file" accept="image/*" hidden onChange={pick} />
      </div>
      {hint && <small>{hint}</small>}
      {err && <small className="err">{err}</small>}
    </div>
  )
}

export function MultiImageField({ label, value = [], onChange, folder }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const input = useRef()
  async function pick(e) {
    const files = [...(e.target.files || [])].filter((f) => f.type.startsWith('image/'))
    e.target.value = ''
    if (!files.length) return
    setBusy(true); setErr('')
    try {
      const urls = []
      for (const f of files) urls.push(await uploadFile(await shrink(f), folder))
      onChange([...(value || []), ...urls])
    } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  return (
    <div className="field">
      <span>{label}</span>
      <div className="multi-img">
        {(value || []).map((u, i) => (
          <div key={u + i} className="multi-img__item">
            <img src={u} alt="" />
            <button type="button" aria-label="Remove image" onClick={() => onChange(value.filter((_, j) => j !== i))}><Trash2 size={14} /></button>
          </div>
        ))}
        <button type="button" className="multi-img__add" onClick={() => input.current.click()} disabled={busy}>
          {busy ? <Loader2 className="spin" /> : <Upload />}<span>{busy ? 'Uploading…' : 'Add photos'}</span>
        </button>
        <input ref={input} type="file" accept="image/*" multiple hidden onChange={pick} />
      </div>
      {err && <small className="err">{err}</small>}
    </div>
  )
}

export function FileField({ label, value, onChange, accept = 'application/pdf', folder = 'files' }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const input = useRef()
  async function pick(e) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    setBusy(true); setErr('')
    try { onChange(await uploadFile(f, folder)) } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  return (
    <div className="field">
      <span>{label}</span>
      <div className="file-field">
        {value ? <a href={value} target="_blank" rel="noreferrer">View current file</a> : <span className="muted">No file</span>}
        <button type="button" className="btn btn--sm" onClick={() => input.current.click()} disabled={busy}>{busy ? 'Uploading…' : value ? 'Replace' : 'Upload'}</button>
        {value && <button type="button" className="btn btn--sm btn--ghost" onClick={() => onChange('')}>Remove</button>}
        <input ref={input} type="file" accept={accept} hidden onChange={pick} />
      </div>
      {err && <small className="err">{err}</small>}
    </div>
  )
}

// Resize large photos in the browser before upload (max 1800px, WebP) — keeps storage and page weight down.
async function shrink(file, max = 1800) {
  if (!/image\/(jpeg|png|webp)/.test(file.type) || file.size < 350_000) return file
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height))
    const c = document.createElement('canvas')
    c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale)
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
    const blob = await new Promise((r) => c.toBlob(r, 'image/webp', 0.82))
    if (!blob || blob.size >= file.size) return file
    return new File([blob], file.name.replace(/\.\w+$/, '.webp'), { type: 'image/webp' })
  } catch { return file }
}

/* ---------------------------------------------------------------- drawer */
export function Drawer({ title, open, onClose, children, footer }) {
  useEffect(() => {
    if (!open) return
    const k = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="drawer-wrap" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="adrawer" role="dialog" aria-modal="true" aria-label={title}>
        <header className="adrawer__head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X /></button>
        </header>
        <div className="adrawer__body">{children}</div>
        {footer && <footer className="adrawer__foot">{footer}</footer>}
      </aside>
    </div>
  )
}

export function Confirm({ text, onYes, children }) {
  return (
    <button
      type="button" className="icon-btn icon-btn--danger" aria-label="Delete"
      onClick={(e) => { e.stopPropagation(); if (window.confirm(text)) onYes() }}
    >
      {children || <Trash2 size={18} />}
    </button>
  )
}

export function StatusPill({ value }) {
  return <span className={`pill pill--${String(value).replace(/[^a-z_]/gi, '')}`}>{String(value).replace(/_/g, ' ')}</span>
}

export function Empty({ title, children }) {
  return <div className="a-empty"><h3>{title}</h3>{children}</div>
}
