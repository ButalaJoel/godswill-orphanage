import { Link } from 'react-router-dom'
import { listDonations, listCampaigns, listMessages, listSubscribers } from '../lib/api.js'
import { useAsync } from '../lib/hooks.jsx'
import { money, usdValue } from '../config/site.js'
import { useSettings } from '../lib/hooks.jsx'
import { fmtDateTime, StatusPill } from './kit.jsx'

function MonthlyChart({ donations, rate }) {
  const months = []
  const d = new Date(); d.setDate(1)
  for (let i = 11; i >= 0; i--) {
    const m = new Date(d.getFullYear(), d.getMonth() - i, 1)
    months.push({ key: `${m.getFullYear()}-${m.getMonth()}`, label: m.toLocaleString('en-GB', { month: 'short' }), total: 0 })
  }
  for (const x of donations) {
    if (x.status !== 'completed') continue
    const t = new Date(x.created_at)
    const row = months.find((m) => m.key === `${t.getFullYear()}-${t.getMonth()}`)
    if (row) row.total += usdValue(x, rate)
  }
  const max = Math.max(...months.map((m) => m.total), 1)
  return (
    <div className="chart" role="img" aria-label="Completed donations per month, last 12 months">
      {months.map((m) => (
        <div key={m.key} className="chart__col" title={`${m.label}: ${money(m.total)}`}>
          <span className="chart__v">{m.total ? money(m.total) : ''}</span>
          <div className="chart__bar" style={{ height: `${(m.total / max) * 100}%` }} />
          <span className="chart__l">{m.label}</span>
        </div>
      ))}
    </div>
  )
}

export default function Overview() {
  const dons = useAsync(listDonations, [])
  const camps = useAsync(() => listCampaigns({ all: true }), [])
  const msgs = useAsync(listMessages, [])
  const subs = useAsync(listSubscribers, [])
  const { settings } = useSettings()
  const rate = settings?.usd_to_ugx
  const all = dons.data || []
  const done = all.filter((d) => d.status === 'completed')
  const total = done.reduce((s, d) => s + usdValue(d, rate), 0)
  const now = new Date()
  const thisMonth = done.filter((d) => { const t = new Date(d.created_at); return t.getMonth() === now.getMonth() && t.getFullYear() === now.getFullYear() }).reduce((s, d) => s + usdValue(d, rate), 0)
  const donors = new Set(done.map((d) => (d.donor_email || '').toLowerCase()).filter(Boolean)).size
  const monthly = new Set(all.filter((d) => d.frequency === 'monthly' && d.status !== 'failed').map((d) => d.donor_email)).size
  const pending = all.filter((d) => d.status === 'pending')
  const newMsgs = (msgs.data || []).filter((m) => m.status === 'new')

  return (
    <div>
      <h1 className="a-title">Overview</h1>
      <div className="kpis">
        <div className="kpi"><span>Raised (all time)</span><strong>{money(total)}</strong></div>
        <div className="kpi"><span>Raised this month</span><strong>{money(thisMonth)}</strong></div>
        <div className="kpi"><span>Donors</span><strong>{donors}</strong><small>{monthly} giving monthly</small></div>
        <Link className="kpi kpi--link" to="donations?status=pending"><span>To confirm</span><strong>{pending.length}</strong><small>pending gifts</small></Link>
        <Link className="kpi kpi--link" to="messages"><span>New messages</span><strong>{newMsgs.length}</strong></Link>
        <Link className="kpi kpi--link" to="subscribers"><span>Subscribers</span><strong>{subs.data?.length ?? '—'}</strong></Link>
      </div>

      <div className="a-grid">
        <section className="panel panel--wide">
          <h2>Donations, last 12 months <small className="muted">(US dollars; Mobile Money converted)</small></h2>
          <MonthlyChart donations={all} rate={rate} />
        </section>

        <section className="panel">
          <div className="panel__head"><h2>Recent gifts</h2><Link to="donations">All donations</Link></div>
          {all.length ? (
            <ul className="rows">
              {all.slice(0, 6).map((d) => (
                <li key={d.id}>
                  <div><strong>{d.donor_name || 'Anonymous'}</strong><small>{fmtDateTime(d.created_at)} · {d.designation || 'General'}</small></div>
                  <div className="rows__r"><strong>{money(d.amount, d.currency)}</strong><StatusPill value={d.status} /></div>
                </li>
              ))}
            </ul>
          ) : <p className="muted">No gifts recorded yet. They’ll appear here as soon as someone gives on the website.</p>}
        </section>

        <section className="panel">
          <div className="panel__head"><h2>Appeals</h2><Link to="campaigns">Manage</Link></div>
          <ul className="rows">
            {(camps.data || []).map((c) => {
              const pct = c.goal_amount ? Math.min(100, Math.round((c.raised / c.goal_amount) * 100)) : null
              return (
                <li key={c.id} className="rows__stack">
                  <div className="rows__line"><strong>{c.title}</strong><span>{money(c.raised)}{c.goal_amount ? ` of ${money(c.goal_amount)}` : ''}</span></div>
                  {pct != null && <div className="mini-bar"><div style={{ width: `${pct}%` }} /></div>}
                </li>
              )
            })}
          </ul>
        </section>

        <section className="panel">
          <div className="panel__head"><h2>New messages</h2><Link to="messages">Inbox</Link></div>
          {newMsgs.length ? (
            <ul className="rows">
              {newMsgs.slice(0, 5).map((m) => (
                <li key={m.id}><div><strong>{m.name}</strong><small>{m.kind} · {fmtDateTime(m.created_at)}</small></div></li>
              ))}
            </ul>
          ) : <p className="muted">You’re all caught up.</p>}
        </section>
      </div>
    </div>
  )
}
