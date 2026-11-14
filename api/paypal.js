// POST /api/paypal  { action, ... }
//   create-order        { amount, meta }            → { id }
//   capture-order       { orderId, meta }           → { ok, amount }
//   plan                { amount }                  → { planId }   (monthly giving; plans are created once per amount and reused)
//   confirm-subscription{ subscriptionId, meta }    → { ok }
import { send, readBody, onlyPost, paypal, paypalConfigured, saveDonation, cleanMeta, validAmount, db } from './_lib.js'

const ORG = "The Legacy of Love Global Foundation"

export default async function handler(req, res) {
  if (!onlyPost(req, res)) return
  if (!paypalConfigured()) return send(res, 501, { error: 'PayPal is not connected on the server yet.' })
  const body = await readBody(req)
  try {
    switch (body.action) {
      case 'create-order': return send(res, 200, await createOrder(body))
      case 'capture-order': return send(res, 200, await captureOrder(body))
      case 'plan': return send(res, 200, await planFor(body))
      case 'confirm-subscription': return send(res, 200, await confirmSubscription(body))
      default: return send(res, 400, { error: 'Unknown action' })
    }
  } catch (e) {
    console.error('[paypal]', body.action, e.message, e.paypal ? JSON.stringify(e.paypal) : '')
    return send(res, e.status && e.status < 500 ? 400 : 500, { error: e.message })
  }
}

async function createOrder({ amount, meta = {} }) {
  const value = validAmount(amount)
  if (!value) throw Object.assign(new Error('Choose an amount between $1 and $100,000.'), { status: 400 })
  const m = cleanMeta(meta)
  const order = await paypal('/v2/checkout/orders', {
    method: 'POST',
    body: {
      intent: 'CAPTURE',
      purchase_units: [{
        amount: { currency_code: 'USD', value: value.toFixed(2) },
        description: `Gift to ${ORG}${m.designation ? ` — ${m.designation}` : ''}`.slice(0, 127),
        custom_id: (m.campaign_id || m.designation || 'general').slice(0, 127),
        soft_descriptor: 'LEGACYOFLOVE',
      }],
      payment_source: {
        paypal: { experience_context: { brand_name: ORG, shipping_preference: 'NO_SHIPPING', user_action: 'PAY_NOW' } },
      },
    },
  })
  return { id: order.id }
}

async function captureOrder({ orderId, meta = {} }) {
  if (!/^[A-Z0-9]{10,30}$/.test(orderId || '')) throw Object.assign(new Error('Invalid order.'), { status: 400 })
  let cap
  try {
    cap = await paypal(`/v2/checkout/orders/${orderId}/capture`, { method: 'POST' })
  } catch (e) {
    // Already captured (e.g. the donor double-clicked) — read it instead
    if (/ORDER_ALREADY_CAPTURED/.test(JSON.stringify(e.paypal || ''))) cap = await paypal(`/v2/checkout/orders/${orderId}`)
    else throw e
  }
  const c = cap.purchase_units?.[0]?.payments?.captures?.[0]
  if (cap.status !== 'COMPLETED' || !c || c.status === 'DECLINED') {
    throw Object.assign(new Error('The payment was not completed. No money was taken.'), { status: 400 })
  }
  const payer = cap.payer || {}
  const m = cleanMeta(meta)
  await saveDonation({
    ...m,
    donor_name: m.donor_name || [payer.name?.given_name, payer.name?.surname].filter(Boolean).join(' ') || null,
    donor_email: m.donor_email || payer.email_address || null,
    amount: Number(c.amount.value),
    currency: c.amount.currency_code,
    frequency: 'once',
    method: cap.payment_source?.card ? 'card' : 'paypal',
    status: c.status === 'COMPLETED' ? 'completed' : 'pending',
    provider_ref: c.id,
  })
  return { ok: true, amount: Number(c.amount.value), status: c.status }
}

/* ---------------------------------------------------------------- monthly giving */
async function getSettings() {
  const client = db()
  if (!client) return { client: null, s: {} }
  const { data } = await client.from('settings').select('paypal_plans, paypal_product_id').eq('id', 1).maybeSingle()
  return { client, s: data || {} }
}

async function planFor({ amount }) {
  const value = validAmount(amount)
  if (!value) throw Object.assign(new Error('Choose a monthly amount between $1 and $100,000.'), { status: 400 })
  const key = String(value)
  const { client, s } = await getSettings()
  const plans = s.paypal_plans || {}
  if (plans[key]) return { planId: plans[key] }

  let productId = s.paypal_product_id
  if (!productId) {
    const p = await paypal('/v1/catalogs/products', {
      method: 'POST',
      body: { name: `Monthly gift — ${ORG}`, type: 'SERVICE', category: 'CHARITY', description: 'Monthly donation to support children in Kiboga, Uganda' },
    })
    productId = p.id
  }
  const plan = await paypal('/v1/billing/plans', {
    method: 'POST',
    body: {
      product_id: productId,
      name: `Monthly gift of $${value}`,
      status: 'ACTIVE',
      billing_cycles: [{
        frequency: { interval_unit: 'MONTH', interval_count: 1 },
        tenure_type: 'REGULAR', sequence: 1, total_cycles: 0,
        pricing_scheme: { fixed_price: { value: value.toFixed(2), currency_code: 'USD' } },
      }],
      payment_preferences: { auto_bill_outstanding: true, payment_failure_threshold: 2 },
    },
  })
  if (client) {
    await client.from('settings').update({ paypal_product_id: productId, paypal_plans: { ...plans, [key]: plan.id } }).eq('id', 1)
  }
  return { planId: plan.id }
}

async function confirmSubscription({ subscriptionId, meta = {} }) {
  if (!/^I-[A-Z0-9]{8,30}$/.test(subscriptionId || '')) throw Object.assign(new Error('Invalid subscription.'), { status: 400 })
  const sub = await paypal(`/v1/billing/subscriptions/${subscriptionId}`)
  if (!['ACTIVE', 'APPROVED'].includes(sub.status)) {
    throw Object.assign(new Error('The monthly gift was not activated. No money was taken.'), { status: 400 })
  }
  const amount = Number(sub.billing_info?.last_payment?.amount?.value || sub.shipping_amount?.value || meta.amount || 0)
  const m = cleanMeta(meta)
  await saveDonation({
    ...m,
    donor_email: m.donor_email || sub.subscriber?.email_address || null,
    amount: amount || validAmount(meta.amount),
    currency: 'USD',
    frequency: 'monthly',
    method: 'paypal_subscription',
    status: sub.billing_info?.last_payment ? 'completed' : 'pending',
    provider_ref: `${subscriptionId}:first`,
    subscription_id: subscriptionId,
  })
  return { ok: true, status: sub.status }
}
