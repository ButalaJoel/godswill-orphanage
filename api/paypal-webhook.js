// POST /api/paypal-webhook — PayPal calls this for every monthly payment and refund.
// Set it up in developer.paypal.com → your app → Webhooks → Add webhook:
//   URL: https://<your domain>/api/paypal-webhook
//   Events: PAYMENT.SALE.COMPLETED, PAYMENT.SALE.REFUNDED, PAYMENT.CAPTURE.REFUNDED, BILLING.SUBSCRIPTION.CANCELLED
// Then copy the Webhook ID into the PAYPAL_WEBHOOK_ID environment variable.
import { send, readBody, onlyPost, paypal, paypalConfigured, db, env, saveDonation } from './_lib.js'

export default async function handler(req, res) {
  if (!onlyPost(req, res)) return
  if (!paypalConfigured() || !env('PAYPAL_WEBHOOK_ID')) return send(res, 501, { error: 'Webhook not configured' })
  const event = await readBody(req)

  // Verify the event really came from PayPal
  const h = (k) => req.headers[k] || req.headers[k.toLowerCase()]
  const check = await paypal('/v1/notifications/verify-webhook-signature', {
    method: 'POST',
    body: {
      auth_algo: h('paypal-auth-algo'), cert_url: h('paypal-cert-url'), transmission_id: h('paypal-transmission-id'),
      transmission_sig: h('paypal-transmission-sig'), transmission_time: h('paypal-transmission-time'),
      webhook_id: env('PAYPAL_WEBHOOK_ID'), webhook_event: event,
    },
  }).catch(() => ({}))
  if (check.verification_status !== 'SUCCESS') return send(res, 400, { error: 'Signature check failed' })

  const r = event.resource || {}
  const client = db()
  try {
    if (event.event_type === 'PAYMENT.SALE.COMPLETED' && r.billing_agreement_id) {
      // A monthly payment. Copy donor details from the first gift of this subscription.
      let base = {}
      if (client) {
        const { data: rows } = await client.from('donations').select('*').eq('subscription_id', r.billing_agreement_id).order('created_at')
        const first = rows?.[0]
        if (first && rows.length === 1 && String(first.provider_ref).endsWith(':first')) {
          // This is the first month: turn the sign-up record into the real payment instead of adding a second row.
          await client.from('donations').update({
            status: 'completed', provider_ref: r.id, amount: Number(r.amount?.total || first.amount),
          }).eq('id', first.id)
          return send(res, 200, { ok: true })
        }
        if (first) {
          const { id, created_at, provider_ref, status, amount, ...rest } = first
          base = rest
        }
      }
      await saveDonation({
        ...base,
        amount: Number(r.amount?.total || r.amount?.value || 0),
        currency: r.amount?.currency || 'USD',
        frequency: 'monthly',
        method: 'paypal_subscription',
        subscription_id: r.billing_agreement_id,
        status: 'completed',
        provider_ref: r.id,
      })
    }
    if (/REFUNDED$/.test(event.event_type || '') && client) {
      const ref = r.sale_id || r.links?.find?.((l) => l.rel === 'up')?.href?.split('/').pop() || r.id
      await client.from('donations').update({ status: 'refunded' }).eq('provider_ref', ref)
    }
  } catch (e) {
    console.error('[paypal-webhook]', e.message)
    return send(res, 500, { error: e.message })
  }
  return send(res, 200, { ok: true })
}
