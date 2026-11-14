// GET /api/health — tells the donate page which payment options are switched on (no secrets returned).
import { send, db, env, paypalConfigured, mtnConfigured, airtelConfigured } from './_lib.js'
import { gatewayConfigured } from './_gateway.js'

export default function handler(req, res) {
  const gw = gatewayConfigured()
  send(res, 200, {
    ok: true,
    database: Boolean(db()),
    paypal: paypalConfigured(),
    paypalEnv: env('PAYPAL_ENV') === 'sandbox' ? 'sandbox' : 'live',
    paypalWebhook: Boolean(env('PAYPAL_WEBHOOK_ID')),
    momoGateway: gw,
    mtn: gw || mtnConfigured(),
    airtel: gw || airtelConfigured(),
    momoTest: env('MOMO_GATEWAY_TEST') === 'true' || (mtnConfigured() && env('MTN_ENV') !== 'production') || (airtelConfigured() && env('AIRTEL_ENV') !== 'production'),
  })
}
