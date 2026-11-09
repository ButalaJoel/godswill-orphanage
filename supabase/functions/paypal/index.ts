// Supabase Edge Function: creates and captures PayPal orders on the server,
// so donation amounts and "completed" status can't be faked from the browser.
//
// Deploy:  supabase functions deploy paypal --no-verify-jwt
// Secrets: supabase secrets set PAYPAL_CLIENT_ID=... PAYPAL_SECRET=... PAYPAL_ENV=live
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const API = Deno.env.get('PAYPAL_ENV') === 'sandbox' ? 'https://api-m.sandbox.paypal.com' : 'https://api-m.paypal.com'

async function token() {
  const auth = btoa(`${Deno.env.get('PAYPAL_CLIENT_ID')}:${Deno.env.get('PAYPAL_SECRET')}`)
  const r = await fetch(`${API}/v1/oauth2/token`, {
    method: 'POST',
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
  })
  if (!r.ok) throw new Error('PayPal authentication failed')
  return (await r.json()).access_token as string
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const { action, orderId, meta = {} } = await req.json()
    const amount = Math.round(Number(meta.amount) * 100) / 100
    const t = await token()

    if (action === 'create') {
      if (!(amount >= 1 && amount <= 100000)) return json({ error: 'Invalid amount' }, 400)
      const r = await fetch(`${API}/v2/checkout/orders`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          intent: 'CAPTURE',
          purchase_units: [{
            amount: { currency_code: 'USD', value: amount.toFixed(2) },
            description: `Gift to God's Will Orphanage${meta.designation ? ` — ${String(meta.designation).slice(0, 80)}` : ''}`,
          }],
          application_context: { brand_name: "God's Will Orphanage", shipping_preference: 'NO_SHIPPING' },
        }),
      })
      const order = await r.json()
      if (!r.ok) return json({ error: order.message || 'Could not create order' }, 400)
      return json({ id: order.id })
    }

    if (action === 'capture') {
      const r = await fetch(`${API}/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' },
      })
      const cap = await r.json()
      if (!r.ok || cap.status !== 'COMPLETED') return json({ error: 'Payment not completed' }, 400)
      const unit = cap.purchase_units?.[0]?.payments?.captures?.[0]
      const paid = Number(unit?.amount?.value || 0)
      const payer = cap.payer || {}

      const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
      const { error } = await db.from('donations').upsert({
        donor_name: meta.anonymous ? 'Anonymous' : (meta.donor_name || [payer.name?.given_name, payer.name?.surname].filter(Boolean).join(' ')),
        donor_email: meta.donor_email || payer.email_address,
        amount: paid,
        currency: unit?.amount?.currency_code || 'USD',
        frequency: 'once',
        campaign_id: meta.campaign_id || null,
        designation: meta.designation || null,
        child_id: meta.child_id || null,
        method: 'paypal',
        status: 'completed',
        provider_ref: unit?.id || orderId,
        message: meta.message || null,
        anonymous: !!meta.anonymous,
        wants_updates: meta.wants_updates !== false,
      }, { onConflict: 'provider_ref' })
      if (error) return json({ error: error.message }, 500)
      return json({ ok: true, amount: paid })
    }

    return json({ error: 'Unknown action' }, 400)
  } catch (e) {
    return json({ error: (e as Error).message }, 500)
  }
})
