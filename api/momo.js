// POST /api/momo { action: 'request', network: 'mtn'|'airtel', phone, amount (UGX), meta }
//   → sends a payment prompt to the donor's phone, records a pending donation, returns { reference }
// POST /api/momo { action: 'status', network, reference }
//   → { status: 'pending' | 'completed' | 'failed', message }
//
// Uses the payment gateway (api/_gateway.js) when MOMO_GATEWAY_URL is set; otherwise MTN MoMo and
// Airtel Money directly (momodeveloper.mtn.com, developers.airtel.africa).
import { randomUUID } from 'node:crypto'
import { send, readBody, onlyPost, env, db, saveDonation, cleanMeta, ugPhone, mtnConfigured, airtelConfigured } from './_lib.js'
import { gatewayConfigured, gatewayRequest, gatewayStatus } from './_gateway.js'

export default async function handler(req, res) {
  if (!onlyPost(req, res)) return
  const body = await readBody(req)
  const network = body.network === 'airtel' ? 'airtel' : 'mtn'
  const viaGateway = gatewayConfigured()
  const ready = viaGateway || (network === 'mtn' ? mtnConfigured() : airtelConfigured())
  if (!ready) return send(res, 501, { error: `${network === 'mtn' ? 'MTN' : 'Airtel'} Mobile Money is not connected yet.` })
  try {
    if (body.action === 'request') return send(res, 200, await requestPayment(network, body, viaGateway))
    if (body.action === 'status') return send(res, 200, await checkStatus(network, String(body.reference || ''), viaGateway))
    return send(res, 400, { error: 'Unknown action' })
  } catch (e) {
    console.error('[momo]', network, body.action, e.message)
    return send(res, e.status || 500, { error: e.message })
  }
}

async function requestPayment(network, { phone, amount, meta = {} }, viaGateway) {
  const msisdn = ugPhone(phone)
  if (!msisdn) throw Object.assign(new Error('Enter a Ugandan mobile number, for example 0772 123456.'), { status: 400 })
  const ugx = Math.round(Number(amount))
  if (!(ugx >= 500 && ugx <= 5_000_000)) throw Object.assign(new Error('Mobile Money gifts must be between UGX 500 and UGX 5,000,000.'), { status: 400 })
  const m = cleanMeta({ ...meta, donor_phone: `+256${msisdn}` })

  const reference = viaGateway
    ? await gatewayRequest({ network, msisdn, ugx, reference: randomUUID() })
    : network === 'mtn' ? await mtnRequest(msisdn, ugx) : await airtelRequest(msisdn, ugx)
  await saveDonation({
    ...m, amount: ugx, currency: 'UGX', frequency: 'once', method: network === 'mtn' ? 'mtn_momo' : 'airtel_money',
    status: 'pending', provider_ref: `${network}:${reference}`,
  })
  return { reference }
}

async function checkStatus(network, reference, viaGateway) {
  if (!/^[\w.:-]{4,80}$/.test(reference)) throw Object.assign(new Error('Invalid reference.'), { status: 400 })
  const result = viaGateway ? await gatewayStatus(reference) : network === 'mtn' ? await mtnStatus(reference) : await airtelStatus(reference)
  if (result.status !== 'pending') {
    const client = db()
    if (client) {
      await client.from('donations').update({ status: result.status }).eq('provider_ref', `${network}:${reference}`).eq('status', 'pending')
    }
  }
  return result
}

/* ---------------------------------------------------------------- MTN */
const mtnBase = () => (env('MTN_ENV') === 'production' ? 'https://proxy.momoapi.mtn.com' : 'https://sandbox.momodeveloper.mtn.com')
const mtnTarget = () => env('MTN_TARGET_ENVIRONMENT') || (env('MTN_ENV') === 'production' ? 'mtnuganda' : 'sandbox')
// The MTN sandbox only accepts EUR; production Uganda uses UGX.
const mtnCurrency = () => (env('MTN_ENV') === 'production' ? 'UGX' : 'EUR')

async function mtnToken() {
  const r = await fetch(`${mtnBase()}/collection/token/`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${env('MTN_API_USER')}:${env('MTN_API_KEY')}`).toString('base64')}`,
      'Ocp-Apim-Subscription-Key': env('MTN_SUBSCRIPTION_KEY'),
    },
  })
  const j = await r.json().catch(() => ({}))
  if (!r.ok || !j.access_token) throw new Error('Could not sign in to MTN MoMo. Check the MTN keys.')
  return j.access_token
}

async function mtnRequest(msisdn, ugx) {
  const ref = randomUUID()
  const r = await fetch(`${mtnBase()}/collection/v1_0/requesttopay`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${await mtnToken()}`,
      'X-Reference-Id': ref,
      'X-Target-Environment': mtnTarget(),
      'Ocp-Apim-Subscription-Key': env('MTN_SUBSCRIPTION_KEY'),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: String(ugx),
      currency: mtnCurrency(),
      externalId: ref.slice(0, 20),
      payer: { partyIdType: 'MSISDN', partyId: `256${msisdn}` },
      payerMessage: 'Gift to The Legacy of Love Global Foundation',
      payeeNote: 'Donation',
    }),
  })
  if (r.status !== 202) {
    const t = await r.text()
    throw Object.assign(new Error(`MTN did not accept the request${t ? `: ${t.slice(0, 160)}` : ''}`), { status: 400 })
  }
  return ref
}

async function mtnStatus(ref) {
  const r = await fetch(`${mtnBase()}/collection/v1_0/requesttopay/${ref}`, {
    headers: {
      Authorization: `Bearer ${await mtnToken()}`,
      'X-Target-Environment': mtnTarget(),
      'Ocp-Apim-Subscription-Key': env('MTN_SUBSCRIPTION_KEY'),
    },
  })
  const j = await r.json().catch(() => ({}))
  if (j.status === 'SUCCESSFUL') return { status: 'completed' }
  if (j.status === 'FAILED' || j.status === 'REJECTED' || j.status === 'TIMEOUT') {
    return { status: 'failed', message: j.reason === 'APPROVAL_REJECTED' ? 'The payment was declined on the phone.' : 'The payment did not go through.' }
  }
  return { status: 'pending' }
}

/* ---------------------------------------------------------------- Airtel */
const airtelBase = () => (env('AIRTEL_ENV') === 'production' ? 'https://openapi.airtel.africa' : 'https://openapiuat.airtel.africa')
const airtelHeaders = (token) => ({ Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Accept: '*/*', 'X-Country': 'UG', 'X-Currency': 'UGX' })

async function airtelToken() {
  const r = await fetch(`${airtelBase()}/auth/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: '*/*' },
    body: JSON.stringify({ client_id: env('AIRTEL_CLIENT_ID'), client_secret: env('AIRTEL_CLIENT_SECRET'), grant_type: 'client_credentials' }),
  })
  const j = await r.json().catch(() => ({}))
  if (!r.ok || !j.access_token) throw new Error('Could not sign in to Airtel Money. Check the Airtel keys.')
  return j.access_token
}

async function airtelRequest(msisdn, ugx) {
  const id = `LOL${Date.now()}${Math.floor(Math.random() * 1000)}`
  const r = await fetch(`${airtelBase()}/merchant/v1/payments/`, {
    method: 'POST',
    headers: airtelHeaders(await airtelToken()),
    body: JSON.stringify({
      reference: 'Legacy of Love gift',
      subscriber: { country: 'UG', currency: 'UGX', msisdn },
      transaction: { amount: ugx, country: 'UG', currency: 'UGX', id },
    }),
  })
  const j = await r.json().catch(() => ({}))
  if (!r.ok || j.status?.success === false) {
    throw Object.assign(new Error(`Airtel did not accept the request${j.status?.message ? `: ${j.status.message}` : ''}`), { status: 400 })
  }
  return id
}

async function airtelStatus(id) {
  const r = await fetch(`${airtelBase()}/standard/v1/payments/${id}`, { headers: airtelHeaders(await airtelToken()) })
  const j = await r.json().catch(() => ({}))
  const s = j.data?.transaction?.status
  if (s === 'TS') return { status: 'completed' }
  if (s === 'TF' || s === 'TE') return { status: 'failed', message: j.data?.transaction?.message || 'The payment did not go through.' }
  return { status: 'pending' }
}
