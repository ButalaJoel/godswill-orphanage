import { Fragment, useMemo, useState } from 'react'
import { Download, Mail, Phone, MessageCircle, Archive, Search } from 'lucide-react'
import { listMessages, updateMessage, deleteMessage, listSubscribers, deleteSubscriber } from '../lib/api.js'
import { useAsync } from '../lib/hooks.jsx'
import { Confirm, Empty, downloadCSV, fmtDateTime, fmtDate, useToast } from './kit.jsx'

const KINDS = { '': 'All', contact: 'Contact', sponsorship: 'Sponsorship', volunteer: 'Volunteers', partner: 'Partners' }
const LABELS = { sponsor_type: 'Sponsoring as', skills: 'Wants to help with', dates: 'Available', country: 'Country', organisation: 'Organisation' }

export function Messages({ onChange }) {
  const { data, reload } = useAsync(listMessages, [])
  const [kind, setKind] = useState('')
  const [showArchived, setShowArchived] = useState(false)
  const [openId, setOpenId] = useState(null)
  const toast = useToast()
  const rows = useMemo(() => (data || []).filter((m) => (!kind || m.kind === kind) && (showArchived ? m.status === 'archived' : m.status !== 'archived')), [data, kind, showArchived])
  const open = rows.find((m) => m.id === openId) || null

  async function setStatus(m, status) {
    await updateMessage(m.id, { status })
    const fresh = await listMessages()
    onChange?.(fresh.filter((x) => x.status === 'new').length)
    reload()
  }
  async function select(m) {
    setOpenId(m.id)
    if (m.status === 'new') await setStatus(m, 'read')
  }
  const counts = (k) => (data || []).filter((m) => m.status === 'new' && (!k || m.kind === k)).length

  return (
    <div>
      <div className="a-head">
        <h1 className="a-title">Inbox</h1>
        <label className="check" style={{ margin: 0 }}><input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} /> <span>Show archived</span></label>
      </div>
      <div className="seg seg--wide">
        {Object.entries(KINDS).map(([k, l]) => (
          <button key={k} className={kind === k ? 'is-on' : ''} onClick={() => setKind(k)}>{l}{counts(k) ? <span className="badge">{counts(k)}</span> : null}</button>
        ))}
      </div>
      {rows.length ? (
        <div className="inbox">
          <ul className="inbox__list">
            {rows.map((m) => (
              <li key={m.id}>
                <button className={`inbox__item ${m.status === 'new' ? 'is-new' : ''} ${openId === m.id ? 'is-open' : ''}`} onClick={() => select(m)}>
                  <span className="inbox__top"><strong>{m.name}</strong><small>{fmtDateTime(m.created_at)}</small></span>
                  <span className="inbox__kind">{KINDS[m.kind] || m.kind}</span>
                  <span className="inbox__snip">{m.message || Object.values(m.meta || {}).join(' · ')}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="inbox__view">
            {open ? (
              <article>
                <header className="inbox__vhead">
                  <div><h2>{open.name}</h2><p className="muted">{KINDS[open.kind]} · {fmtDateTime(open.created_at)}</p></div>
                  <div className="a-actions">
                    {open.status !== 'archived'
                      ? <button className="btn btn--sm btn--ghost" onClick={() => { setStatus(open, 'archived'); setOpenId(null); toast('Archived') }}><Archive size={15} /> Archive</button>
                      : <button className="btn btn--sm btn--ghost" onClick={() => setStatus(open, 'read')}>Move to inbox</button>}
                    <Confirm text="Delete this message permanently?" onYes={async () => { await deleteMessage(open.id); setOpenId(null); toast('Deleted'); reload() }} />
                  </div>
                </header>
                <div className="inbox__contact">
                  {open.email && <a className="btn btn--sm" href={`mailto:${open.email}?subject=${encodeURIComponent('Re: your message to The Legacy of Love Global Foundation')}`}><Mail size={15} /> Reply by email</a>}
                  {open.phone && <a className="btn btn--sm btn--ghost" href={`tel:${open.phone}`}><Phone size={15} /> {open.phone}</a>}
                  {open.phone && <a className="btn btn--sm btn--ghost" href={`https://wa.me/${open.phone.replace(/\D/g, '')}`} target="_blank" rel="noreferrer"><MessageCircle size={15} /> WhatsApp</a>}
                </div>
                <dl className="inbox__meta">
                  <dt>Email</dt><dd>{open.email || '—'}</dd>
                  {Object.entries(open.meta || {}).filter(([k]) => k !== 'consent').map(([k, v]) => <Fragment key={k}><dt>{LABELS[k] || k}</dt><dd>{String(v) || '—'}</dd></Fragment>)}
                </dl>
                {open.message && <p className="inbox__msg">{open.message}</p>}
              </article>
            ) : <p className="muted inbox__placeholder">Select a message to read it.</p>}
          </div>
        </div>
      ) : <Empty title={showArchived ? 'No archived messages' : 'Inbox is empty'}>Messages from the contact, sponsorship, volunteer and partner forms land here.</Empty>}
    </div>
  )
}

export function Subscribers() {
  const { data, reload } = useAsync(listSubscribers, [])
  const [q, setQ] = useState('')
  const toast = useToast()
  const rows = (data || []).filter((s) => !q || s.email.includes(q.toLowerCase()))
  return (
    <div>
      <div className="a-head">
        <h1 className="a-title">Newsletter subscribers</h1>
        <div className="a-actions">
          <button className="btn btn--ghost btn--sm" onClick={() => { navigator.clipboard?.writeText(rows.map((s) => s.email).join(', ')); toast('Emails copied — paste into the BCC field') }}>Copy all emails</button>
          <button className="btn btn--sm" onClick={() => downloadCSV('subscribers.csv', rows, [{ label: 'Email', key: 'email' }, { label: 'Name', key: 'name' }, { label: 'Joined', key: 'created_at' }])}><Download size={16} /> Export CSV</button>
        </div>
      </div>
      <p className="muted">{data?.length || 0} people want updates. Export the list to send a newsletter from Gmail or Mailchimp.</p>
      <div className="toolbar"><div className="search"><Search size={16} /><input placeholder="Search email" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search subscribers" /></div></div>
      {rows.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Email</th><th>Joined</th><th /></tr></thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id}>
                  <td data-label="Email">{s.email}</td>
                  <td data-label="Joined">{fmtDate(s.created_at)}</td>
                  <td><Confirm text={`Remove ${s.email}?`} onYes={async () => { await deleteSubscriber(s.id); toast('Removed'); reload() }} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <Empty title="No subscribers yet">People who sign up in the website footer appear here.</Empty>}
    </div>
  )
}
