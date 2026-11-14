// Mobile Money through the payment gateway company (one integration for MTN and Airtel).
//
// Switch on by adding in Vercel:  MOMO_GATEWAY_URL  (e.g. https://api.yourgateway.com/v1)
//                                 MOMO_GATEWAY_KEY  (the secret API key they issue)
//
// ⚠ When the gateway's API documentation arrives, check the three marked spots below
//   (request path + body, status path, and the field names in the replies) and adjust them to match.
import { env } from './_lib.js'

export const gatewayConfigured = () => Boolean(env('MOMO_GATEWAY_URL') && env('MOMO_GATEWAY_KEY'))

const base = () => env('MOMO_GATEWAY_URL').replace(/\/$/, '')
const headers = () => ({
  Authorization: `Bearer ${env('MOMO_GATEWAY_KEY')}`,
  'Content-Type': 'application/json',
  Accept: 'application/json',
})

// Ask the gateway to send a payment prompt to the donor's phone. Returns the gateway's reference.
export async function gatewayRequest({ network, msisdn, ugx, reference }) {
  // ① request path and body — match the gateway docs
  const r = await fetch(`${base()}/collections`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      network,                    // 'mtn' | 'airtel'
      phone: `256${msisdn}`,      // 2567XXXXXXXX
      amount: ugx,
      currency: 'UGX',
      reference,                  // our own unique id
      description: 'Gift to The Legacy of Love Global Foundation',
    }),
  })
  const j = await r.json().catch(() => ({}))
  if (!r.ok || j.success === false || j.status === 'error') {
    throw Object.assign(new Error(`The payment service did not accept the request${j.message ? `: ${j.message}` : ''}`), { status: 400 })
  }
  // ② the reply's reference field — match the gateway docs
  return String(j.reference || j.transaction_id || j.transactionId || j.id || j.data?.reference || j.data?.id || reference)
}

// Check a payment. Returns 'completed' | 'failed' | 'pending'.
export async function gatewayStatus(ref) {
  // ③ status path and field — match the gateway docs
  const r = await fetch(`${base()}/collections/${encodeURIComponent(ref)}`, { headers: headers() })
  const j = await r.json().catch(() => ({}))
  const s = String(j.status || j.data?.status || j.transaction?.status || '').toLowerCase()
  if (['successful', 'success', 'completed', 'complete', 'paid', 'succeeded'].includes(s)) return { status: 'completed' }
  if (['failed', 'declined', 'rejected', 'cancelled', 'canceled', 'expired', 'timeout'].includes(s)) {
    return { status: 'failed', message: j.message || j.data?.message || 'The payment did not go through. No money was taken.' }
  }
  return { status: 'pending' }
}
