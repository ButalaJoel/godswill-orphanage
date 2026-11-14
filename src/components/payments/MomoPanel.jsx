// Mobile Money: the donor enters their number, approves the prompt on their phone with their PIN,
// and this panel waits for MTN / Airtel to confirm. Falls back to "send to our number" until the APIs are connected.
import { useEffect, useRef, useState } from 'react'
import { Loader2, Smartphone, CheckCircle2 } from 'lucide-react'
import { momoApi, recordDonation } from '../../lib/api.js'
import { SITE } from '../../config/site.js'

const ugxFmt = (n) => `UGX ${Math.round(Number(n) || 0).toLocaleString('en-UG')}`
const guessNetwork = (phone) => {
  const d = String(phone).replace(/\D/g, '').replace(/^256/, '').replace(/^0/, '')
  if (/^7[678]|^39/.test(d)) return 'mtn'
  if (/^7[0245]|^20/.test(d)) return 'airtel'
  return null
}

export default function MomoPanel({ amountUsd, frequency, meta, detailsOk, health, settings, onDone, onError }) {
  const rate = Number(settings?.usd_to_ugx) || 3700
  const suggested = Math.max(500, Math.round((amountUsd * rate) / 1000) * 1000)
  const [ugx, setUgx] = useState(suggested)
  useEffect(() => setUgx(suggested), [suggested])
  const live = { mtn: Boolean(health?.mtn), airtel: Boolean(health?.airtel) }
  const anyLive = live.mtn || live.airtel

  const [phone, setPhone] = useState('')
  const [network, setNetwork] = useState(live.mtn ? 'mtn' : 'airtel')
  const [stage, setStage] = useState('form') // form | waiting
  const [txn, setTxn] = useState('')
  const [busy, setBusy] = useState(false)
  const poll = useRef()
  useEffect(() => () => clearTimeout(poll.current), [])
  useEffect(() => { const g = guessNetwork(phone); if (g && live[g]) setNetwork(g) }, [phone]) // eslint-disable-line react-hooks/exhaustive-deps

  const amountRow = (
    <div className="field">
      <label htmlFor="momo-amt">Amount in Uganda shillings</label>
      <input id="momo-amt" inputMode="numeric" value={ugx} onChange={(e) => setUgx(Number(e.target.value.replace(/\D/g, '')) || '')} />
      <small>About {ugxFmt(rate)} to $1. Change the amount if you like.</small>
    </div>
  )
  const oneOff = frequency === 'monthly' && <p className="muted pp-note">Mobile Money gifts are one-time payments. For automatic monthly giving, use PayPal or card.</p>

  async function send() {
    if (!detailsOk) return onError('Add your name and a valid email first.')
    if (!(ugx >= 500)) return onError('Enter at least UGX 500.')
    setBusy(true); onError('')
    try {
      const { reference } = await momoApi('request', { network, phone, amount: ugx, meta })
      setStage('waiting')
      const started = Date.now()
      const check = async () => {
        try {
          const r = await momoApi('status', { network, reference })
          if (r.status === 'completed') return onDone({ currency: 'UGX', amount: String(ugx) })
          if (r.status === 'failed') { setStage('form'); return onError(r.message || 'The payment did not go through. No money was taken.') }
        } catch { /* keep waiting */ }
        if (Date.now() - started > 180000) return onDone({ currency: 'UGX', amount: String(ugx), pending: '1' })
        poll.current = setTimeout(check, 4000)
      }
      poll.current = setTimeout(check, 5000)
    } catch (e) { onError(e.message) } finally { setBusy(false) }
  }

  async function confirmManual() {
    if (!detailsOk) return onError('Add your name and a valid email first.')
    setBusy(true); onError('')
    try {
      await recordDonation({ ...meta, amount: ugx, currency: 'UGX', frequency: 'once', method: 'mobile_money', provider_ref: txn.trim() || null, status: 'pending' })
      onDone({ currency: 'UGX', amount: String(ugx), pending: '1' })
    } catch (e) { onError(e.message) } finally { setBusy(false) }
  }

  if (anyLive) {
    if (stage === 'waiting') {
      return (
        <div className="momo-wait" role="status">
          <Smartphone className="momo-wait__icon" aria-hidden="true" />
          <h3>Check your phone</h3>
          <p>We’ve sent a request for <strong>{ugxFmt(ugx)}</strong> to <strong>{phone}</strong>. Enter your {network === 'mtn' ? 'MTN MoMo' : 'Airtel Money'} PIN to approve it.</p>
          <p className="muted momo-wait__status"><Loader2 className="spin" size={16} /> Waiting for confirmation…</p>
          <button className="btn btn--ghost btn--sm" onClick={() => { clearTimeout(poll.current); setStage('form') }}>Use a different number</button>
        </div>
      )
    }
    return (
      <div className="pay-panel">
        {health?.momoTest && <p className="notice notice--warn"><strong>Test mode.</strong> No real money moves.</p>}
        {oneOff}
        <div className="networks" role="radiogroup" aria-label="Mobile Money network">
          {[['mtn', 'MTN MoMo'], ['airtel', 'Airtel Money']].map(([k, l]) => (
            <button key={k} type="button" role="radio" aria-checked={network === k} disabled={!live[k]}
              className={`network network--${k} ${network === k ? 'is-on' : ''}`} onClick={() => setNetwork(k)}>
              {network === k && <CheckCircle2 size={16} aria-hidden="true" />} {l}{!live[k] ? ' (soon)' : ''}
            </button>
          ))}
        </div>
        <div className="form-row">
          <div className="field">
            <label htmlFor="momo-phone">Mobile Money number</label>
            <input id="momo-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="0772 123456" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          {amountRow}
        </div>
        <button className="btn btn--give btn--lg btn--block" onClick={send} disabled={busy || !detailsOk || !phone}>
          {busy ? <><Loader2 className="spin" size={20} /> Sending request…</> : `Send ${ugxFmt(ugx)} request to my phone`}
        </button>
        <p className="muted pp-note">You’ll get a prompt on your phone. Nothing is taken until you enter your PIN.</p>
      </div>
    )
  }

  if (settings?.mobile_money_numbers) {
    return (
      <div className="pay-panel">
        {oneOff}
        <p>Send your gift by Mobile Money to:</p>
        <pre className="pay-details">{settings.mobile_money_numbers}</pre>
        <div className="form-row">
          {amountRow}
          <div className="field">
            <label htmlFor="momo-txn">Transaction ID <span className="muted">(optional)</span></label>
            <input id="momo-txn" value={txn} onChange={(e) => setTxn(e.target.value)} placeholder="From your confirmation SMS" />
          </div>
        </div>
        <button className="btn btn--give btn--lg btn--block" onClick={confirmManual} disabled={busy || !detailsOk}>I’ve sent my gift</button>
      </div>
    )
  }

  return (
    <div className="pay-panel">
      <p><strong>Instant Mobile Money checkout is coming soon.</strong> To give by MTN MoMo or Airtel Money today, call or WhatsApp us on <a href={SITE.contact.phoneHref}>{SITE.contact.phone}</a>.</p>
      <a className="btn btn--ghost" href={`https://wa.me/${SITE.contact.whatsapp}?text=${encodeURIComponent(`Hello, I would like to give ${ugxFmt(ugx)} by Mobile Money to ${SITE.name}.`)}`} target="_blank" rel="noreferrer">Message us on WhatsApp</a>
    </div>
  )
}
