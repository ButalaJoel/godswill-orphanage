// Central organisation config. Edit here (or override from the dashboard → Settings).
export const SITE = {
  name: "God's Will Orphanage and Charity Organisation",
  shortName: "God's Will",
  acronym: 'GWOCO',
  tagline: 'A home, a meal and a future for the children of Kiboga.',
  founded: 2016,
  founder: 'Michelle Bazatsinda',
  location: 'Masode, Kiboga District, Uganda',
  url: 'https://www.godswillafrica.org',

  contact: {
    phone: '+256 763 809794',
    phoneHref: 'tel:+256763809794',
    // Confirm this number is on WhatsApp before launch.
    whatsapp: '256763809794',
    email: 'bazatsindamichelleplatine@gmail.com',
    // Old site also listed info@godswill-orpch.org — switch here once a domain mailbox is set up.
  },

  social: {
    facebook: '',
    instagram: '',
    youtube: '',
  },

  payments: {
    currency: 'USD',
    // PayPal.me link from the current site — used as fallback until a PayPal Client ID is set.
    paypalMe: 'https://www.paypal.com/paypalme/godswillorphanage38',
    paypalClientId: import.meta.env.VITE_PAYPAL_CLIENT_ID || '',
    // Mobile Money switches on automatically once the gateway URL is configured.
    mobileMoneyEnabled: Boolean(import.meta.env.VITE_MOMO_GATEWAY_URL),
    mobileMoneyGateway: import.meta.env.VITE_MOMO_GATEWAY_URL || '',
  },

  sponsorshipMonthly: 38,
  cowPrice: 800,
}

// Every figure here is derived from the organisation's own published costs:
// $38/month sponsors a child, $800 buys a dairy cow. Editable in Dashboard → Settings.
export const IMPACT_TIERS = [
  { amount: 19, label: "Half a month of a child's school, food and care" },
  { amount: 38, label: "A full month of school, food and care for one child" },
  { amount: 114, label: 'Three months of school, food and care for one child' },
  { amount: 400, label: 'Half of a dairy cow for the orphanage herd' },
  { amount: 800, label: 'A whole dairy cow, giving milk to the children every day' },
]

export function describeImpact(amount, tiers = IMPACT_TIERS) {
  const n = Number(amount) || 0
  if (!n) return 'Choose an amount to see what it does.'
  const exact = tiers.find((t) => Number(t.amount) === n)
  if (exact) return exact.label
  if (n >= 800) {
    const cows = Math.floor(n / 800)
    return cows > 1 ? `${cows} dairy cows for the orphanage herd` : 'A whole dairy cow for the orphanage herd'
  }
  if (n >= 38) {
    const months = Math.floor(n / 38)
    return `${months} month${months > 1 ? 's' : ''} of school, food and care for one child`
  }
  return 'Food, school and care for the children at God’s Will'
}

export const money = (n, cur = 'USD') =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(Number(n) || 0)
