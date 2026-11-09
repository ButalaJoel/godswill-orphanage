import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { PayPalScriptProvider, PayPalButtons } from '@paypal/react-paypal-js'
import { Lock, Smartphone, Landmark, CreditCard, Heart, ShieldCheck } from 'lucide-react'
import { AmountPicker, ImpactLine } from '../components/Giving.jsx'
import { listCampaigns, recordDonation, capturePayPalOrder, createPayPalOrder, isDemo } from '../lib/api.js'
import { useAsync, useDocumentTitle, useSettings } from '../lib/hooks.jsx'
import { SITE, money } from '../config/site.js'
import { ShareButtons } from './Campaign.jsx'

const METHODS = [
  { id: 'paypal', label: 'PayPal or card', icon: CreditCard },
  { id: 'momo', label: 'Mobile Money', icon: Smartphone },
  { id: 'bank', label: 'Bank transfer', icon: Landmark },
]

export default function Donate() {
  useDocumentTitle('Donate', 'Give to God’s Will Orphanage in Kiboga, Uganda — once or monthly, with PayPal or card.')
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
  const [method, setMethod] = useState('paypal')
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
    const q = new URLSearchParams({ amount: String(amount), frequency, purpose, ...extra })
    nav(`/donate/thank-you?${q}`)
  }

  // Monthly PayPal subscriptions need a plan ID per amount (Dashboard → Settings → PayPal plans)
  const planId = settings?.paypal_plans?.[String(amount)] || null
  const clientId = SITE.payments.paypalClientId

  async function payWithLink() {
    if (!detailsOk) return setErr('Add your name and a valid email first.')
    setBusy(true); setErr('')
    try {
      await recordDonation({ ...meta, method: 'paypal_link', status: 'pending' })
      window.open(`${SITE.payments.paypalMe}/${amount}USD`, '_blank', 'noopener')
      thanks({ pending: '1' })
    } catch (x) { setErr(x.message) } finally { setBusy(false) }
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
        <img src="/images/happy-faces.webp" alt="Children smiling at God’s Will" />
        <div className="donate__side-text">
          <p className="donate__quote">“Giving life to those who will give love to others.”</p>
          <ul className="donate__trust">
            <li><ShieldCheck size={18} /> Secure payments through PayPal</li>
            <li><Heart size={18} /> Every gift goes to the children’s care</li>
            <li><Lock size={18} /> We never see or store card details</li>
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

          {method === 'paypal' && (
            <div className="pay-panel">
              {!detailsOk && <p className="notice notice--warn">Add your name and email above to continue.</p>}
              {clientId && (frequency === 'once' || planId) ? (
                <div className={detailsOk ? '' : 'is-locked'} aria-disabled={!detailsOk}>
                  <PayPalScriptProvider options={{ clientId, currency: 'USD', components: 'buttons', ...(frequency === 'monthly' ? { vault: true, intent: 'subscription' } : { intent: 'capture' }) }}>
                    {frequency === 'monthly' ? (
                      <PayPalButtons
                        style={{ shape: 'pill', label: 'subscribe', height: 50 }}
                        disabled={!detailsOk}
                        forceReRender={[amount, planId]}
                        createSubscription={(_, actions) => actions.subscription.create({ plan_id: planId, custom_id: meta.donor_email })}
                        onApprove={async (data) => {
                          try { await recordDonation({ ...meta, method: 'paypal_subscription', provider_ref: data.subscriptionID, status: 'pending' }) } catch { /* recorded by webhook */ }
                          thanks()
                        }}
                        onError={() => setErr('PayPal could not complete the payment. Try again or choose another method.')}
                      />
                    ) : (
                      <PayPalButtons
                        style={{ shape: 'pill', label: 'donate', height: 50 }}
                        disabled={!detailsOk}
                        forceReRender={[amount, meta.campaign_id, meta.donor_email]}
                        createOrder={async (_, actions) => {
                          if (!isDemo) return createPayPalOrder(meta)
                          return actions.order.create({ purchase_units: [{ amount: { currency_code: 'USD', value: String(amount) }, description: `Gift to God's Will Orphanage — ${purpose}` }] })
                        }}
                        onApprove={async (data, actions) => {
                          try {
                            if (isDemo) await actions.order.capture()
                            await capturePayPalOrder(data.orderID, meta)
                            thanks()
                          } catch (x) { setErr(x.message || 'Payment was approved but not confirmed. Please contact us.') }
                        }}
                        onError={() => setErr('PayPal could not complete the payment. Try again or choose another method.')}
                      />
                    )}
                  </PayPalScriptProvider>
                </div>
              ) : (
                <>
                  <p>{frequency === 'monthly'
                    ? 'You’ll make your first gift on PayPal. We’ll email you to set up your monthly giving.'
                    : 'You’ll finish your gift securely on PayPal. You can pay with a PayPal account or a card.'}</p>
                  <button className="btn btn--give btn--lg btn--block" onClick={payWithLink} disabled={busy || !detailsOk}>
                    <Heart className="heart" size={22} fill="currentColor" aria-hidden="true" />
                    {busy ? 'Opening PayPal…' : `Give ${money(amount)} with PayPal`}
                  </button>
                </>
              )}
            </div>
          )}

          {method === 'momo' && (
            <div className="pay-panel">
              {SITE.payments.mobileMoneyEnabled ? (
                <p>Mobile Money checkout is enabled. {/* gateway integration point — see README */}</p>
              ) : settings?.mobile_money_numbers ? (
                <>
                  <p>Send your gift by MTN Mobile Money or Airtel Money to:</p>
                  <pre className="pay-details">{settings.mobile_money_numbers}</pre>
                  <p className="muted">Then tap below so we can match your payment and thank you.</p>
                  <button className="btn btn--give btn--lg btn--block" onClick={() => pledgeOffline('mobile_money')} disabled={busy || !detailsOk}>I’ve sent my gift</button>
                </>
              ) : (
                <>
                  <p><strong>Instant Mobile Money checkout is coming soon.</strong> To give by MTN MoMo or Airtel Money today, call or WhatsApp us on <a href={SITE.contact.phoneHref}>{SITE.contact.phone}</a> and we’ll guide you.</p>
                  <a className="btn btn--ghost" href={`https://wa.me/${SITE.contact.whatsapp}?text=${encodeURIComponent(`Hello, I would like to give ${money(amount)} by Mobile Money to God's Will Orphanage.`)}`} target="_blank" rel="noreferrer">Message us on WhatsApp</a>
                </>
              )}
            </div>
          )}

          {method === 'bank' && (
            <div className="pay-panel">
              {settings?.bank_details ? (
                <>
                  <p>Transfer your gift to:</p>
                  <pre className="pay-details">{settings.bank_details}</pre>
                  <button className="btn btn--give btn--lg btn--block" onClick={() => pledgeOffline('bank')} disabled={busy || !detailsOk}>I’ve made my transfer</button>
                </>
              ) : (
                <p>For bank transfers, email <a href={`mailto:${SITE.contact.email}`}>{SITE.contact.email}</a> or call <a href={SITE.contact.phoneHref}>{SITE.contact.phone}</a> and we’ll send our account details.</p>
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
  return (
    <section className="thanks">
      <div className="wrap thanks__in">
        <motion.div className="thanks__heart" initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 14 }}>
          <Heart size={56} fill="currentColor" />
          {[...Array(8)].map((_, i) => (
            <motion.span key={i} className="burst" initial={{ opacity: 1, x: 0, y: 0, scale: 0.6 }} animate={{ opacity: 0, x: Math.cos((i / 8) * Math.PI * 2) * 90, y: Math.sin((i / 8) * Math.PI * 2) * 90, scale: 1 }} transition={{ duration: 0.9, delay: 0.15, ease: 'easeOut' }} />
          ))}
        </motion.div>
        <h1>Thank you{amount ? ` for your ${money(amount)}${monthly ? ' monthly' : ''} gift` : ''}.</h1>
        <p className="lead">
          {pending
            ? 'Once your payment comes through, our team will confirm it by email. Your kindness reaches the children of Kiboga directly.'
            : `Your gift to ${p.get('purpose') || 'God’s Will'} is on its way to the children of Kiboga. A receipt is on its way to your inbox.`}
        </p>
        <h2 className="share-title">Double your impact — share it</h2>
        <ShareButtons title="God’s Will Orphanage" text="I just gave to God’s Will Orphanage in Kiboga, Uganda. Join me:" url={window.location.origin + '/donate'} />
        <div className="btn-row center">
          <Link className="btn btn--ghost" to="/stories">Read stories from the home</Link>
          <Link className="btn btn--ghost" to="/">Back to home</Link>
        </div>
      </div>
    </section>
  )
}
