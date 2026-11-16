import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Lock, Smartphone, Landmark, CreditCard, Heart, ShieldCheck, Wallet } from 'lucide-react'
import { AmountPicker, ImpactLine } from '../components/Giving.jsx'
import PayPalPanel from '../components/payments/PayPalPanel.jsx'
import MomoPanel from '../components/payments/MomoPanel.jsx'
import { listCampaigns, recordDonation, getPaymentHealth } from '../lib/api.js'
import { useAsync, useDocumentTitle, useSettings } from '../lib/hooks.jsx'
import { SITE, money } from '../config/site.js'
import { ShareButtons } from './Campaign.jsx'

const METHODS = [
  { id: 'card', label: 'Debit or credit card', icon: CreditCard },
  { id: 'paypal', label: 'PayPal', icon: Wallet },
  { id: 'momo', label: 'Mobile Money', icon: Smartphone },
  { id: 'bank', label: 'Bank transfer', icon: Landmark },
]

export default function Donate() {
  useDocumentTitle('Donate', 'Give to The Legacy of Love Global Foundation in Kiboga, Uganda — once or monthly, with PayPal or card.')
  const [params] = useSearchParams()
  const nav = useNavigate()
  const { settings } = useSettings()
  const camps = useAsync(() => listCampaigns(), [])

  const [amount, setAmount] = useState(() => Number(params.get('amount')) || 38)
  const [frequency, setFrequency] = useState(() => (params.get('frequency') === 'once' ? 'once' : params.get('frequency') === 'monthly' ? 'monthly' : 'monthly'))
  const [campaignSlug, setCampaignSlug] = useState(params.get('campaign') || '')
  const designation = params.get('designation') || ''
  const childId = params.get('child') || null

  const [donor, setDonor] = useState({ name: '', email: '', message: '', anonymous: false, updates: true })
  // Open on Card once PayPal is connected; until then PayPal (the PayPal.me link) is the quickest way to give.
  const [method, setMethod] = useState(SITE.payments.paypalClientId ? 'card' : 'paypal')
  const health = useAsync(getPaymentHealth, [])
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const campaign = camps.data?.find((c) => c.slug === campaignSlug)
  const purpose = campaign?.title || designation || 'Where it is needed most'
  const ready = !campaignSlug || !camps.loading // wait for the appeal to load so the gift is linked to it
  const detailsOk = ready && donor.name.trim() && /\S+@\S+\.\S+/.test(donor.email) && amount >= 1

  const meta = useMemo(() => ({
    amount: Number(amount), currency: 'USD', frequency,
    campaign_id: campaign?.id || null, designation: designation || campaign?.title || null, child_id: childId,
    donor_name: donor.anonymous ? 'Anonymous' : donor.name.trim(), donor_email: donor.email.trim(),
    message: donor.message.trim() || null, anonymous: donor.anonymous, wants_updates: donor.updates,
  }), [amount, frequency, campaign, designation, childId, donor])

  const thanks = (extra = {}) => {
    const q = new URLSearchParams({ amount: String(amount), frequency: extra.currency === 'UGX' ? 'once' : frequency, purpose, ...extra })
    nav(`/donate/thank-you?${q}`)
  }

  async function pledgeOffline(kind) {
    if (!detailsOk) return setErr('Add your name and a valid email first.')
    setBusy(true); setErr('')
    try {
      await recordDonation({ ...meta, method: kind, status: 'pending' })
      thanks({ pending: '1', method: kind })
    } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }

  useEffect(() => { setErr('') }, [amount, frequency, method])

  return (
    <div className="donate">
      <div className="donate__side">
        <img src="/images/happy-faces.webp" alt="Children smiling at The Legacy of Love Global Foundation" />
        <div className="donate__side-text">
          <p className="donate__quote">“Giving life to those who will give love to others.”</p>
          <ul className="donate__trust">
            <li><ShieldCheck size={18} /> Card and PayPal payments secured by PayPal</li>
            <li><Heart size={18} /> Every gift goes to the children’s care</li>
            <li><Lock size={18} /> We never see or store your card details</li>
            <li><Smartphone size={18} /> MTN MoMo and Airtel Money welcome</li>
          </ul>
        </div>
      </div>

      <div className="donate__main">
        <Link to="/" className="crumb">Back to the website</Link>
        <h1>Make a gift</h1>
        <p className="lead">You’re giving to: <strong>{purpose}</strong></p>

        <section className="donate__step" aria-labelledby="step1">
          <h2 id="step1"><span className="step-n">1</span> Your gift</h2>
          <AmountPicker {...{ amount, setAmount, frequency, setFrequency }} idPrefix="don" />
          <ImpactLine amount={amount} frequency={frequency} />
          {!designation && (camps.data?.length > 1) && (
            <div className="field">
              <label htmlFor="campaign">Use my gift for</label>
              <select id="campaign" value={campaignSlug} onChange={(e) => setCampaignSlug(e.target.value)}>
                <option value="">Where it is needed most</option>
                {camps.data.filter((c) => c.slug !== 'where-most-needed').map((c) => <option key={c.id} value={c.slug}>{c.title}</option>)}
              </select>
            </div>
          )}
        </section>

        <section className="donate__step" aria-labelledby="step2">
          <h2 id="step2"><span className="step-n">2</span> Your details</h2>
          <div className="form-row">
            <div className="field"><label htmlFor="d-name">Full name</label><input id="d-name" autoComplete="name" value={donor.name} onChange={(e) => setDonor({ ...donor, name: e.target.value })} /></div>
            <div className="field"><label htmlFor="d-email">Email</label><input id="d-email" type="email" autoComplete="email" value={donor.email} onChange={(e) => setDonor({ ...donor, email: e.target.value })} /><small>For your thank-you and receipt.</small></div>
          </div>
          <div className="field"><label htmlFor="d-msg">Message or dedication <span className="muted">(optional)</span></label><input id="d-msg" placeholder="e.g. In memory of…" value={donor.message} onChange={(e) => setDonor({ ...donor, message: e.target.value })} /></div>
          <label className="check"><input type="checkbox" checked={donor.anonymous} onChange={(e) => setDonor({ ...donor, anonymous: e.target.checked })} /> <span>Keep my gift anonymous</span></label>
          <label className="check"><input type="checkbox" checked={donor.updates} onChange={(e) => setDonor({ ...donor, updates: e.target.checked })} /> <span>Send me updates about the children</span></label>
        </section>

        <section className="donate__step" aria-labelledby="step3">
          <h2 id="step3"><span className="step-n">3</span> Payment</h2>
          <div className="methods" role="tablist" aria-label="Payment method">
            {METHODS.map((m) => (
              <button key={m.id} role="tab" aria-selected={method === m.id} className={`method ${method === m.id ? 'is-on' : ''}`} onClick={() => setMethod(m.id)}>
                <m.icon size={20} aria-hidden="true" /> {m.label}
              </button>
            ))}
          </div>

          {err && <div className="notice notice--err" role="alert">{err}</div>}

          {(method === 'card' || method === 'paypal') && (
            <PayPalPanel
              key={method} source={method} amount={amount} frequency={frequency} meta={meta} detailsOk={detailsOk}
              health={health.data} settings={settings} onDone={thanks} onError={setErr}
            />
          )}

          {method === 'momo' && (
            <MomoPanel amountUsd={amount} frequency={frequency} meta={meta} detailsOk={detailsOk} health={health.data} settings={settings} onDone={thanks} onError={setErr} />
          )}

          {method === 'bank' && (
            <div className="pay-panel">
              {settings?.bank_details ? (
                <>
                  <p>Transfer your gift to:</p>
                  <pre className="pay-details">{settings.bank_details}</pre>
                  <p className="muted">Use your name as the payment reference, then let us know below so we can thank you.</p>
                  <button className="btn btn--give btn--lg btn--block" onClick={() => pledgeOffline('bank')} disabled={busy || !detailsOk}>I’ve made my transfer</button>
                </>
              ) : (
                <p>For bank transfers, email <a href={`mailto:${SITE.contact.email}`}>{SITE.contact.email}</a> or call <a href={SITE.contact.phoneHref}>{SITE.contact.phone}</a> and we’ll send our account details. To pay by card now, choose “Debit or credit card”.</p>
              )}
            </div>
          )}
        </section>
        <p className="donate__fine">By giving you agree to our <Link to="/privacy">privacy policy</Link>. Questions? Call {SITE.contact.phone}.</p>
      </div>
    </div>
  )
}

export function ThankYou() {
  const [p] = useSearchParams()
  useDocumentTitle('Thank you')
  const amount = Number(p.get('amount')) || 0
  const monthly = p.get('frequency') === 'monthly'
  const pending = p.get('pending') === '1'
  const currency = p.get('currency') || 'USD'
  return (
    <section className="thanks">
      <div className="wrap thanks__in">
        <motion.div className="thanks__heart" initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 14 }}>
          <Heart size={56} fill="currentColor" />
          {[...Array(8)].map((_, i) => (
            <motion.span key={i} className="burst" initial={{ opacity: 1, x: 0, y: 0, scale: 0.6 }} animate={{ opacity: 0, x: Math.cos((i / 8) * Math.PI * 2) * 90, y: Math.sin((i / 8) * Math.PI * 2) * 90, scale: 1 }} transition={{ duration: 0.9, delay: 0.15, ease: 'easeOut' }} />
          ))}
        </motion.div>
        <h1>Thank you{amount ? ` for your ${money(amount, currency)}${monthly ? ' monthly' : ''} gift` : ''}.</h1>
        <p className="lead">
          {pending
            ? 'Once your payment comes through, our team will confirm it by email. Your kindness reaches the children of Kiboga directly.'
            : `Your gift to ${p.get('purpose') || 'The Legacy of Love Global Foundation'} is on its way to the children of Kiboga. You’ll get a payment confirmation from ${currency === 'UGX' ? 'your mobile network' : 'PayPal'} shortly.`}
        </p>
        <h2 className="share-title">Double your impact — share it</h2>
        <ShareButtons title="The Legacy of Love Global Foundation" text="I just gave to The Legacy of Love Global Foundation in Kiboga, Uganda. Join me:" url={window.location.origin + '/donate'} />
        <div className="btn-row center">
          <Link className="btn btn--ghost" to="/stories">Read stories from the home</Link>
          <Link className="btn btn--ghost" to="/">Back to home</Link>
        </div>
      </div>
    </section>
  )
}
