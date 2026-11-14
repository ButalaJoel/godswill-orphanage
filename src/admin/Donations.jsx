import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus, Download, Search } from 'lucide-react'
import { listDonations, saveDonation, deleteDonation, listCampaigns } from '../lib/api.js'
import { useAsync } from '../lib/hooks.jsx'
import { money, usdValue } from '../config/site.js'
import { useSettings } from '../lib/hooks.jsx'
import { Drawer, Confirm, StatusPill, Empty, downloadCSV, fmtDateTime, useToast } from './kit.jsx'

const STATUSES = ['pending', 'completed', 'failed', 'refunded']
const METHODS = { card: 'Card', paypal: 'PayPal', paypal_link: 'PayPal link', paypal_subscription: 'PayPal monthly', mtn_momo: 'MTN MoMo', airtel_money: 'Airtel Money', mobile_money: 'Mobile Money (manual)', bank: 'Bank transfer', cash: 'Cash', cheque: 'Cheque', other: 'Other' }

export default function Donations() {
  const [params, setParams] = useSearchParams()
  const { data, loading, reload } = useAsync(listDonations, [])
  const camps = useAsync(() => listCampaigns({ all: true }), [])
  const toast = useToast()
  const [q, setQ] = useState('')
  const [edit, setEdit] = useState(null)
  const status = params.get('status') || ''
  const { settings } = useSettings()

  const rows = useMemo(() => (data || []).filter((d) =>
    (!status || d.status === status) &&
    (!q || `${d.donor_name} ${d.donor_email} ${d.donor_phone} ${d.designation} ${d.provider_ref}`.toLowerCase().includes(q.toLowerCase()))
  ), [data, status, q])
  const sum = rows.filter((d) => d.status === 'completed').reduce((s, d) => s + usdValue(d, settings?.usd_to_ugx), 0)
  const campName = (id) => camps.data?.find((c) => c.id === id)?.title

  async function setStatus(d, s) {
    try { await saveDonation({ ...d, status: s }); toast(`Marked as ${s}`); reload() } catch (x) { toast(x.message, 'err') }
  }
  async function submit(e) {
    e.preventDefault()
    try {
      await saveDonation({ ...edit, amount: Number(edit.amount), created_at: edit.created_at || new Date().toISOString() })
      toast(edit.id ? 'Donation updated' : 'Donation recorded'); setEdit(null); reload()
    } catch (x) { toast(x.message, 'err') }
  }

  return (
    <div>
      <div className="a-head">
        <h1 className="a-title">Donations</h1>
        <div className="a-actions">
          <button className="btn btn--ghost btn--sm" onClick={() => downloadCSV(`donations-${new Date().toISOString().slice(0, 10)}.csv`, rows, [
            { label: 'Date', key: 'created_at' }, { label: 'Name', key: 'donor_name' }, { label: 'Email', key: 'donor_email' }, { label: 'Phone', key: 'donor_phone' },
            { label: 'Amount', key: 'amount' }, { label: 'Currency', key: 'currency' }, { label: 'Frequency', key: 'frequency' },
            { label: 'For', get: (d) => d.designation || campName(d.campaign_id) || 'General' }, { label: 'Method', key: 'method' },
            { label: 'Status', key: 'status' }, { label: 'Reference', key: 'provider_ref' }, { label: 'Message', key: 'message' },
          ])}><Download size={16} /> Export CSV</button>
          <button className="btn btn--sm" onClick={() => setEdit({ donor_name: '', donor_email: '', amount: '', currency: 'USD', frequency: 'once', method: 'cash', status: 'completed' })}><Plus size={16} /> Record a gift</button>
        </div>
      </div>
      <p className="muted">Gifts made on the website appear automatically. Use “Record a gift” for cash, bank or Mobile Money gifts received directly.</p>

      <div className="toolbar">
        <div className="search"><Search size={16} /><input placeholder="Search name, email, reference" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search donations" /></div>
        <div className="seg">
          {['', ...STATUSES].map((s) => (
            <button key={s} className={status === s ? 'is-on' : ''} onClick={() => setParams(s ? { status: s } : {})}>{s || 'All'}</button>
          ))}
        </div>
        <span className="toolbar__sum">{rows.length} gifts · about {money(sum)} completed</span>
      </div>

      {loading ? null : rows.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Date</th><th>Donor</th><th>Amount</th><th>For</th><th>Method</th><th>Status</th><th /></tr></thead>
            <tbody>
              {rows.map((d) => (
                <tr key={d.id} onClick={() => setEdit(d)} className="clickable">
                  <td data-label="Date">{fmtDateTime(d.created_at)}</td>
                  <td data-label="Donor"><strong>{d.donor_name || 'Anonymous'}</strong><br /><small className="muted">{d.donor_email || d.donor_phone}</small></td>
                  <td data-label="Amount"><strong>{money(d.amount, d.currency)}</strong>{d.frequency === 'monthly' && <small className="muted"> /mo</small>}</td>
                  <td data-label="For">{d.designation || campName(d.campaign_id) || 'General'}</td>
                  <td data-label="Method">{METHODS[d.method] || d.method}</td>
                  <td data-label="Status" onClick={(e) => e.stopPropagation()}>
                    <select className="status-select" value={d.status} onChange={(e) => setStatus(d, e.target.value)} aria-label="Status">
                      {STATUSES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </td>
                  <td onClick={(e) => e.stopPropagation()}><Confirm text="Delete this donation record?" onYes={async () => { await deleteDonation(d.id); toast('Deleted'); reload() }} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <Empty title={status ? `No ${status} gifts` : 'No gifts yet'}>When someone gives on the website, their gift shows up here.</Empty>}

      <Drawer
        title={edit?.id ? 'Donation details' : 'Record a gift'} open={!!edit} onClose={() => setEdit(null)}
        footer={<><button className="btn btn--ghost" onClick={() => setEdit(null)}>Cancel</button><button className="btn" form="don-form">Save</button></>}
      >
        {edit && (
          <form id="don-form" onSubmit={submit}>
            <div className="form-row">
              <div className="field"><label>Donor name</label><input required value={edit.donor_name || ''} onChange={(e) => setEdit({ ...edit, donor_name: e.target.value })} /></div>
              <div className="field"><label>Email</label><input type="email" value={edit.donor_email || ''} onChange={(e) => setEdit({ ...edit, donor_email: e.target.value })} /></div>
            </div>
            <div className="form-row">
              <div className="field"><label>Amount</label><input required type="number" min="1" step="0.01" value={edit.amount} onChange={(e) => setEdit({ ...edit, amount: e.target.value })} /></div>
              <div className="field"><label>Currency</label><select value={edit.currency} onChange={(e) => setEdit({ ...edit, currency: e.target.value })}><option>USD</option><option>UGX</option><option>EUR</option><option>GBP</option></select></div>
            </div>
            <div className="form-row">
              <div className="field"><label>Frequency</label><select value={edit.frequency} onChange={(e) => setEdit({ ...edit, frequency: e.target.value })}><option value="once">One-off</option><option value="monthly">Monthly</option></select></div>
              <div className="field"><label>Method</label><select value={edit.method} onChange={(e) => setEdit({ ...edit, method: e.target.value })}>{Object.entries(METHODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
            </div>
            <div className="form-row">
              <div className="field"><label>Appeal</label>
                <select value={edit.campaign_id || ''} onChange={(e) => setEdit({ ...edit, campaign_id: e.target.value || null })}>
                  <option value="">General</option>
                  {(camps.data || []).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                </select>
              </div>
              <div className="field"><label>Status</label><select value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value })}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
            </div>
            <div className="field"><label>Designation</label><input value={edit.designation || ''} onChange={(e) => setEdit({ ...edit, designation: e.target.value })} placeholder="e.g. Child sponsorship" /></div>
            <div className="field"><label>Reference</label><input value={edit.provider_ref || ''} onChange={(e) => setEdit({ ...edit, provider_ref: e.target.value })} placeholder="Transaction ID or receipt number" /></div>
            <div className="field"><label>Message from donor</label><textarea value={edit.message || ''} onChange={(e) => setEdit({ ...edit, message: e.target.value })} /></div>
            {edit.id && <p className="muted">Received {fmtDateTime(edit.created_at)} · <StatusPill value={edit.status} />{edit.wants_updates ? ' · wants updates' : ''}</p>}
          </form>
        )}
      </Drawer>
    </div>
  )
}
