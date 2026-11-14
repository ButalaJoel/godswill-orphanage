// PayPal and card checkout. Both stay on this page: PayPal opens its own secure window over the page,
// and "card" opens PayPal's card form right here (no PayPal account needed).
import { useEffect, useState } from 'react'
import { PayPalScriptProvider, PayPalButtons, usePayPalScriptReducer, FUNDING } from '@paypal/react-paypal-js'
import { Loader2 } from 'lucide-react'
import { paypalApi, recordDonation, isDemo } from '../../lib/api.js'
import { SITE, money } from '../../config/site.js'

export default function PayPalPanel({ source, amount, frequency, meta, detailsOk, health, settings, onDone, onError }) {
  const clientId = SITE.payments.paypalClientId
  const testMode = health?.paypalEnv === 'sandbox' || import.meta.env.VITE_PAYPAL_ENV === 'sandbox'

  if (!clientId) {
    return source === 'card' ? (
      <p className="notice">Card payments switch on as soon as the foundation’s PayPal account is connected. Until then, please give with PayPal, Mobile Money or bank transfer.</p>
    ) : (
      <>
        <p className="notice">Secure PayPal checkout on this page switches on once the foundation’s PayPal account is connected. For now you can give through the foundation’s PayPal link.</p>
        <a className="btn btn--give btn--lg btn--block" href={`${SITE.payments.paypalMe}/${amount}USD`} target="_blank" rel="noreferrer"
          onClick={(e) => {
            if (!detailsOk) { e.preventDefault(); onError('Add your name and a valid email first.'); return }
            recordDonation({ ...meta, method: 'paypal_link', status: 'pending' }).catch(() => {})
            setTimeout(() => onDone({ pending: '1' }), 300)
          }}>
          Give {money(amount)} on PayPal
        </a>
      </>
    )
  }

  const monthly = frequency === 'monthly'
  return (
    <div className="pp-wrap">
      {testMode && <p className="notice notice--warn"><strong>Test mode.</strong> No real money moves. Pay with a PayPal sandbox account or a sandbox test card.</p>}
      {!detailsOk && <p className="notice notice--warn">Add your name and email above to continue.</p>}
      {monthly && <p className="muted pp-note">You’ll give {money(amount)} every month. You can cancel any time from your PayPal account.</p>}
      <PayPalScriptProvider
        key={monthly ? 'sub' : 'once'}
        options={{
          clientId,
          currency: 'USD',
          components: 'buttons',
          intent: monthly ? 'subscription' : 'capture',
          ...(monthly ? { vault: true } : {}),
          enableFunding: 'card',
          disableFunding: 'paylater,credit,venmo',
        }}
      >
        <Buttons {...{ source, amount, monthly, meta, detailsOk, health, settings, onDone, onError }} />
      </PayPalScriptProvider>
    </div>
  )
}

function Buttons({ source, amount, monthly, meta, detailsOk, health, settings, onDone, onError }) {
  const [{ isPending, isRejected }] = usePayPalScriptReducer()
  const [eligible, setEligible] = useState(true)
  const fundingSource = source === 'card' ? FUNDING.CARD : FUNDING.PAYPAL
  const server = Boolean(health?.paypal)
  const method = source === 'card' ? 'card' : 'paypal'

  useEffect(() => {
    if (isPending || isRejected || !window.paypal?.Buttons) return
    try { setEligible(window.paypal.Buttons({ fundingSource }).isEligible()) } catch { setEligible(true) }
  }, [isPending, isRejected, fundingSource])

  if (isRejected) return <p className="notice notice--err">PayPal couldn’t load. Check your connection and refresh the page, or choose another way to give.</p>
  if (isPending) return <div className="pp-loading"><Loader2 className="spin" /> Loading secure checkout…</div>
  if (!eligible) {
    return <p className="notice">{source === 'card'
      ? (monthly ? 'Monthly card gifts aren’t available through PayPal in your region. Choose PayPal, or switch to a one-time gift.' : 'Card payments aren’t available for your region through PayPal. Please use PayPal or Mobile Money.')
      : 'PayPal isn’t available here. Please choose another way to give.'}</p>
  }

  const guard = (_, actions) => {
    if (!detailsOk) { onError('Add your name and a valid email first.'); return actions.reject() }
    return actions.resolve()
  }
  const fail = (e) => onError(e?.message && !/Window closed|popup/i.test(e.message)
    ? e.message
    : 'The payment was not completed. No money was taken. Try again or choose another way to give.')

  const common = {
    fundingSource,
    style: { layout: 'vertical', shape: 'pill', height: 52, label: monthly ? 'subscribe' : source === 'card' ? 'pay' : 'donate', ...(source === 'paypal' ? { color: 'gold' } : {}) },
    disabled: !detailsOk,
    forceReRender: [amount, monthly, detailsOk, meta.campaign_id, meta.designation, meta.donor_email, meta.donor_name, meta.message],
    onClick: guard,
    onError: fail,
    onCancel: () => onError('You closed the payment window. Nothing was charged.'),
  }

  if (monthly) {
    return (
      <PayPalButtons
        {...common}
        createSubscription={async (_, actions) => {
          const planId = server ? (await paypalApi('plan', { amount })).planId : settings?.paypal_plans?.[String(amount)]
          if (!planId) throw new Error(`Monthly gifts of ${money(amount)} aren’t set up yet. Choose a one-time gift, or a different amount.`)
          return actions.subscription.create({ plan_id: planId, custom_id: (meta.donor_email || '').slice(0, 120) })
        }}
        onApprove={async (data) => {
          try {
            if (server) await paypalApi('confirm-subscription', { subscriptionId: data.subscriptionID, meta })
            else await recordDonation({ ...meta, method: 'paypal_subscription', provider_ref: `${data.subscriptionID}:first`, subscription_id: data.subscriptionID, status: isDemo ? 'completed' : 'pending' })
            onDone()
          } catch (e) { onError(e.message) }
        }}
      />
    )
  }

  return (
    <PayPalButtons
      {...common}
      createOrder={async (_, actions) => {
        if (server) return (await paypalApi('create-order', { amount, meta })).id
        return actions.order.create({
          purchase_units: [{ amount: { currency_code: 'USD', value: Number(amount).toFixed(2) }, description: `Gift to ${SITE.name}` }],
          application_context: { shipping_preference: 'NO_SHIPPING', brand_name: SITE.name },
        })
      }}
      onApprove={async (data, actions) => {
        try {
          if (server) {
            await paypalApi('capture-order', { orderId: data.orderID, meta })
          } else {
            const cap = await actions.order.capture()
            const c = cap.purchase_units?.[0]?.payments?.captures?.[0]
            await recordDonation({ ...meta, method, provider_ref: c?.id || data.orderID, status: isDemo ? 'completed' : 'pending' })
          }
          onDone()
        } catch (e) { onError(e.message) }
      }}
    />
  )
}
