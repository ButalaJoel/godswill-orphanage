// Shared helpers for the Vercel server functions in /api.
// Secrets live only here (Vercel → Settings → Environment Variables), never in the browser.
import { createClient } from '@supabase/supabase-js'

export const env = (k) => (process.env[k] || '').trim()

export function send(res, status, body) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(body))
}

export async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body
  const chunks = []
  for await (const c of req) chunks.push(c)
  const raw = Buffer.concat(chunks).toString('utf8')
  try { return raw ? JSON.parse(raw) : {} } catch { return {} }
}

export function onlyPost(req, res) {
  if (req.method !== 'POST') { send(res, 405, { error: 'Use POST' }); return false }
  return true
}

/* ------------------------------------------------------------------ database (service role, bypasses RLS) */
let admin
export function db() {
  const url = env('SUPABASE_URL') || env('VITE_SUPABASE_URL')
  const key = env('SUPABASE_SERVICE_ROLE_KEY')
  if (!url || !key) return null
  admin ??= createClient(url, key, { auth: { persistSession: false } })
  return admin
}

export async function saveDonation(row) {
  const client = db()
  if (!client) return { skipped: true }
  const { error } = await client.from('donations').upsert(row, { onConflict: 'provider_ref' })
  if (error) throw new Error(`Could not record donation: ${error.message}`)
  return { ok: true }
}

// Only keep the fields a donor is allowed to send us.
export function cleanMeta(m = {}) {
  const str = (v, n = 200) => (v == null ? null : String(v).slice(0, n))
  return {
    donor_name: m.anonymous ? 'Anonymous' : str(m.donor_name, 120),
    donor_email: str(m.donor_email, 160),
    donor_phone: str(m.donor_phone, 30),
    campaign_id: /^[0-9a-f-]{36}$/i.test(m.campaign_id || '') ? m.campaign_id : null,
    designation: str(m.designation, 120),
    child_id: /^[0-9a-f-]{36}$/i.test(m.child_id || '') ? m.child_id : null,
    message: str(m.message, 500),
    anonymous: !!m.anonymous,
    wants_updates: m.wants_updates !== false,
  }
}

export function validAmount(a, min = 1, max = 100000) {
  const n = Math.round(Number(a) * 100) / 100
  return n >= min && n <= max ? n : null
}

/* ------------------------------------------------------------------ PayPal */
export const paypalConfigured = () => Boolean(env('PAYPAL_CLIENT_ID') && env('PAYPAL_CLIENT_SECRET'))
const paypalBase = () => (env('PAYPAL_ENV') === 'sandbox' ? 'https://api-m.sandbox.paypal.com' : 'https://api-m.paypal.com')

let ppToken = { value: '', exp: 0 }
async function paypalToken() {
  if (ppToken.value && Date.now() < ppToken.exp) return ppToken.value
  const auth = Buffer.from(`${env('PAYPAL_CLIENT_ID')}:${env('PAYPAL_CLIENT_SECRET')}`).toString('base64')
  const r = await fetch(`${paypalBase()}/v1/oauth2/token`, {
    method: 'POST',
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
  })
  const j = await r.json()
  if (!r.ok) throw new Error('PayPal sign-in failed. Check PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET and PAYPAL_ENV.')
  ppToken = { value: j.access_token, exp: Date.now() + (j.expires_in - 60) * 1000 }
  return ppToken.value
}

export async function paypal(path, { method = 'GET', body, headers = {} } = {}) {
  const t = await paypalToken()
  const r = await fetch(`${paypalBase()}${path}`, {
    method,
    headers: { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json', Prefer: 'return=representation', ...headers },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await r.text()
  let j = {}
  try { j = text ? JSON.parse(text) : {} } catch { j = { raw: text } }
  if (!r.ok) {
    const detail = j.details?.[0]?.description || j.message || j.error_description || `PayPal error ${r.status}`
    const e = new Error(detail); e.status = r.status; e.paypal = j; throw e
  }
  return j
}

/* ------------------------------------------------------------------ Mobile Money */
export const mtnConfigured = () => Boolean(env('MTN_SUBSCRIPTION_KEY') && env('MTN_API_USER') && env('MTN_API_KEY'))
export const airtelConfigured = () => Boolean(env('AIRTEL_CLIENT_ID') && env('AIRTEL_CLIENT_SECRET'))

// Uganda numbers: accept 07XXXXXXXX, 7XXXXXXXX, +2567XXXXXXXX, 2567XXXXXXXX
export function ugPhone(input) {
  const d = String(input || '').replace(/\D/g, '')
  let local = d
  if (d.startsWith('256')) local = d.slice(3)
  else if (d.startsWith('0')) local = d.slice(1)
  return /^7\d{8}$/.test(local) ? local : null // 9 digits, e.g. 772123456
}
