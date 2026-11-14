import { useEffect, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { getSettings, updateSettings, isDemo, resetDemo, getPaymentHealth } from '../lib/api.js'
import { useSettings } from '../lib/hooks.jsx'
import { IMPACT_TIERS, SITE } from '../config/site.js'
import { useToast } from './kit.jsx'

export default function Settings() {
  const [s, setS] = useState(null)
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const { reload } = useSettings()
  const [health, setHealth] = useState(null)
  useEffect(() => { getPaymentHealth().then(setHealth) }, [])
  useEffect(() => { getSettings().then((x) => setS({ ...x, impact_tiers: x.impact_tiers?.length ? x.impact_tiers : IMPACT_TIERS, plans: Object.entries(x.paypal_plans || {}) })) }, [])
  if (!s) return null
  const set = (k) => (e) => setS({ ...s, [k]: e.target.value })
  const tiers = s.impact_tiers
  const plans = s.plans
  const setPlans = (p) => setS({ ...s, plans: p })

  async function save(e) {
    e.preventDefault(); setBusy(true)
    try {
      await updateSettings({
        children_in_care: Number(s.children_in_care) || 0,
        announcement: s.announcement, announcement_link: s.announcement_link,
        impact_tiers: tiers.filter((t) => t.amount && t.label).map((t) => ({ amount: Number(t.amount), label: t.label })).sort((a, b) => a.amount - b.amount),
        mobile_money_numbers: s.mobile_money_numbers, bank_details: s.bank_details,
        usd_to_ugx: Number(s.usd_to_ugx) || 3700,
        paypal_plans: Object.fromEntries(plans.filter(([a, id]) => a && id).map(([a, id]) => [String(Number(a)), id.trim()])),
      })
      reload(); toast('Settings saved')
    } catch (x) { toast(x.message, 'err') } finally { setBusy(false) }
  }

  return (
    <form onSubmit={save} className="settings">
      <div className="a-head"><h1 className="a-title">Settings</h1><button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save settings'}</button></div>

      <section className="panel">
        <h2>Homepage</h2>
        <div className="field"><label>Children in our care</label><input type="number" min="0" value={s.children_in_care ?? ''} onChange={set('children_in_care')} /><small>Shown in the homepage headline and figures.</small></div>
        <div className="field"><label>Announcement bar</label><input value={s.announcement || ''} onChange={set('announcement')} placeholder="Leave empty to hide the bar" /></div>
        <div className="field"><label>Announcement link</label><input value={s.announcement_link || ''} onChange={set('announcement_link')} placeholder="/campaigns/dairy-herd" /></div>
      </section>

      <section className="panel">
        <h2>Gift amounts</h2>
        <p className="muted">The amounts donors can pick, and what each one does. Keep descriptions honest and based on real costs.</p>
        {tiers.map((t, i) => (
          <div key={i} className="tier-row">
            <div className="field"><label className="sr-only">Amount</label><input type="number" min="1" value={t.amount} onChange={(e) => setS({ ...s, impact_tiers: tiers.map((x, j) => (j === i ? { ...x, amount: e.target.value } : x)) })} aria-label="Amount in USD" /></div>
            <div className="field"><label className="sr-only">What it does</label><input value={t.label} onChange={(e) => setS({ ...s, impact_tiers: tiers.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} aria-label="What this amount does" /></div>
            <button type="button" className="icon-btn icon-btn--danger" aria-label="Remove amount" onClick={() => setS({ ...s, impact_tiers: tiers.filter((_, j) => j !== i) })}><Trash2 size={16} /></button>
          </div>
        ))}
        {tiers.length < 6 && <button type="button" className="btn btn--sm btn--ghost" onClick={() => setS({ ...s, impact_tiers: [...tiers, { amount: '', label: '' }] })}><Plus size={15} /> Add amount</button>}
      </section>

      <section className="panel">
        <h2>Payments</h2>
        <ul className="conn">
          <Conn ok={!isDemo} label="Database" note={isDemo ? 'Not connected — the site is in demo mode' : 'Connected'} />
          <Conn ok={Boolean(SITE.payments.paypalClientId && health?.paypal)} label="Card and PayPal checkout"
            note={!SITE.payments.paypalClientId ? 'Add VITE_PAYPAL_CLIENT_ID in Vercel' : !health?.paypal ? 'Add PAYPAL_CLIENT_SECRET in Vercel' : health.paypalEnv === 'sandbox' ? 'Connected — TEST mode' : 'Connected — live'} />
          <Conn ok={Boolean(health?.paypalWebhook)} label="Monthly payments tracking" note={health?.paypalWebhook ? 'PayPal webhook connected' : 'Add PAYPAL_WEBHOOK_ID to record each month automatically'} />
          <Conn ok={Boolean(health?.mtn)} label="MTN MoMo" note={health?.momoGateway ? 'Connected through the payment gateway' : health?.mtn ? 'Connected' : 'Waiting for the gateway API keys'} />
          <Conn ok={Boolean(health?.airtel)} label="Airtel Money" note={health?.momoGateway ? 'Connected through the payment gateway' : health?.airtel ? 'Connected' : 'Waiting for the gateway API keys'} />
        </ul>
        <div className="field">
          <label>PayPal monthly plans</label>
          <small>Created automatically when someone starts a monthly gift. You only need to edit these if PayPal support asks you to.</small>
          {plans.map(([amt, id], i) => (
            <div key={i} className="tier-row">
              <input type="number" placeholder="Amount" value={amt} onChange={(e) => setPlans(plans.map((x, j) => (j === i ? [e.target.value, id] : x)))} aria-label="Monthly amount" />
              <input placeholder="P-XXXXXXXXXXXX" value={id} onChange={(e) => setPlans(plans.map((x, j) => (j === i ? [amt, e.target.value] : x)))} aria-label="PayPal plan ID" />
              <button type="button" className="icon-btn icon-btn--danger" aria-label="Remove plan" onClick={() => setPlans(plans.filter((_, j) => j !== i))}><Trash2 size={16} /></button>
            </div>
          ))}
          <button type="button" className="btn btn--sm btn--ghost" style={{ justifySelf: 'start' }} onClick={() => setPlans([...plans, ['', '']])}><Plus size={15} /> Add plan</button>
        </div>
        <div className="field"><label>Exchange rate (UGX per US dollar)</label><input type="number" min="1000" value={s.usd_to_ugx ?? 3700} onChange={set('usd_to_ugx')} /><small>Used to suggest Mobile Money amounts and to add shilling gifts to dollar totals. Update it now and then.</small></div>
        <div className="field"><label>Mobile Money numbers</label><textarea rows={3} value={s.mobile_money_numbers || ''} onChange={set('mobile_money_numbers')} placeholder={'MTN MoMo: 07XX XXX XXX (Account name)\nAirtel Money: 07XX XXX XXX'} /><small>Shown on the donate page only while instant Mobile Money checkout isn’t connected. Leave empty to show “call us”.</small></div>
        <div className="field"><label>Bank details</label><textarea rows={4} value={s.bank_details || ''} onChange={set('bank_details')} placeholder={'Bank name\nAccount name\nAccount number\nSWIFT'} /></div>
      </section>

      {isDemo && (
        <section className="panel">
          <h2>Demo data</h2>
          <p className="muted">Clear everything saved in this browser and start again from the original content.</p>
          <button type="button" className="btn btn--ghost" onClick={() => { if (window.confirm('Reset all demo data in this browser?')) { resetDemo(); window.location.reload() } }}>Reset demo data</button>
        </section>
      )}
    </form>
  )
}

function Conn({ ok, label, note }) {
  return <li className={`conn__row ${ok ? 'is-ok' : ''}`}><span className="conn__dot" aria-hidden="true" /><strong>{label}</strong><span className="muted">{note}</span></li>
}
