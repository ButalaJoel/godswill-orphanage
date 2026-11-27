# The Legacy of Love Global Foundation — website, donations and staff dashboard

Website: **www.thelegacyofloveglobalfoundation.org**
React (Vite) site + staff dashboard, Supabase database, and payment functions on Vercel.

```powershell
npm install
npm run dev        # http://localhost:5173 — dashboard at /admin
```

Without any keys the site runs in **demo mode**: built-in content, and the dashboard saves to your browser only.

## Status (19 Nov 2026)

**Live:** https://www.thelegacyofloveglobalfoundation.org (Vercel, domain bought on Porkbun). The non-www and http addresses forward to www.

**Done**
- Database (Supabase org "The Legacy of Love", project `legacy-of-love`), staff login, leadership table with 4 leaders
- Desktop menu grouped into About ▾ / Our work ▾ so it fits on laptops; the mobile ☰ lists every page
- SEO: page titles and descriptions, sitemap, robots.txt, NGO structured data
- Google Search Console: domain verified, sitemap submitted (17 pages), indexing requested for home, donate, about, leadership, sponsor, dairy appeal, programmes and contact
- Google Business Profile: "The Legacy of Love Global Foundation", category Orphanage, service areas Kiboga and Kyankwanzi, address hidden for the children's safety

**Search Console notes**
- "Page with redirect" (3 pages) is expected: those are the http, non-www and http-www addresses. Nothing to fix; don't click Validate fix.
- "URL is unknown to Google" on a new page just means it hasn't been crawled yet.

**Next**
- In about a week, search `site:thelegacyofloveglobalfoundation.org` on Google
- Business Profile: verify when Google asks, add the logo and a cover photo, add the secondary categories Charity and Non-profit organization, find out where the building photo came from
- PayPal keys (sandbox, then live), the Mobile Money gateway keys, and bank and MoMo details in Settings
- Google for Nonprofits, then Ad Grants (about $10k a month of free search ads; needs the NGO registration documents)
- Confirm the founder's name spelling, the real dairy goal, the NGO registration number and social links

---

## Go live — in this order (about 45 minutes)

### 1. Database — Supabase (10 min, free)
1. In the Supabase dashboard, open the organisation menu at the top left (it says **Peacock Paints**), choose **New organization**, name it **The Legacy of Love**, and pick the **Free** plan. A separate organisation keeps the foundation's data apart from Peacock, and lets you hand it over to the client later.
2. Inside the new organisation, click **New project**. Name it `legacy-of-love`, set a strong database password (save it), and choose the region **West EU (Ireland)** or **Central EU (Frankfurt)**. Click **Create**.
   *The free plan allows 2 active projects per account. Peacock is one, so this will be the second.*
3. Open **SQL Editor**, then New query. Paste the whole of **`supabase/setup.sql`** and click **Run**.
4. Go to **Authentication → Sign In / Providers → Email**, turn **off** "Allow new users to sign up", and save.
5. Go to **Authentication → Users → Add user → Create new user**, enter your email and a password, and tick **Auto Confirm User**.
6. In the SQL Editor, run this line with your email in it:
   ```sql
   insert into staff (user_id, email) select id, email from auth.users where email = 'you@example.com';
   ```
7. Open **Project Settings → API** and copy three things: the **Project URL**, the **anon public** key and the **service_role** key.

### 1b. Leadership page (one-off, for databases created before it existed)
In Supabase → SQL Editor, run **`supabase/team.sql`**. It creates the `team` table with the three leaders and adds the new photo to the gallery. After that, manage leaders in **Dashboard → Team**. Fresh installs get it from `setup.sql`.

### 2. PayPal — card + PayPal checkout (10 min)
You need the foundation's **PayPal Business** account, and it has to be able to **receive** money. Check this; some countries' PayPal accounts can only send.
1. Go to **developer.paypal.com** and log in with the foundation's PayPal account. Open **Apps & Credentials**, choose the **Live** tab, then **Create App**.
2. Copy the **Client ID** and the **Secret**.
3. *(Optional, recommended)* In the app, open **Webhooks → Add webhook**:
   - URL: `https://YOUR-DOMAIN/api/paypal-webhook`
   - Events: `PAYMENT.SALE.COMPLETED`, `PAYMENT.SALE.REFUNDED`, `PAYMENT.CAPTURE.REFUNDED`

   Copy the **Webhook ID**. With it, every monthly payment is recorded automatically.

**To test first:** use the **Sandbox** tab instead, and set `PAYPAL_ENV=sandbox` and `VITE_PAYPAL_ENV=sandbox`. The site then shows a "Test mode" notice, and you can pay with PayPal's sandbox test cards. Switch to Live keys before launch.

### 3. Vercel environment variables (5 min)
Go to Vercel → `godswill-orphanage` → **Settings → Environment Variables** and add everything from **`.env.example`** that you have. Then go to **Deployments**, open the `⋯` menu on the latest deployment, and choose **Redeploy**.

| Variable | Value |
| --- | --- |
| `VITE_SITE_URL` | `https://your-domain.org` |
| `VITE_SUPABASE_URL` | Supabase Project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service_role key (secret) |
| `VITE_PAYPAL_CLIENT_ID` and `PAYPAL_CLIENT_ID` | PayPal Client ID |
| `PAYPAL_CLIENT_SECRET` | PayPal Secret |
| `PAYPAL_ENV` and `VITE_PAYPAL_ENV` | `live` (or `sandbox` for testing) |
| `PAYPAL_WEBHOOK_ID` | optional |

After the redeploy, open **/admin → Settings**. The "Payments" box shows a green dot for each service that's connected.

### 4. Domain (10 min + DNS time)
1. Go to Vercel → project → **Settings → Domains** and type the name you want (`thelegacyofloveglobalfoundation.org`). If it's available, Vercel offers to **buy** it and connects it automatically.
2. If you buy it somewhere else (Namecheap, GoDaddy), add it in Vercel and copy the DNS records Vercel shows into the registrar's DNS settings.
3. Add both `yourdomain.org` and `www.yourdomain.org`, and set one to redirect to the other.
4. Update `VITE_SITE_URL` to the new domain, then Redeploy.

### 5. Mobile Money — through the payment gateway
The gateway company covers both MTN and Airtel with one set of keys.
1. Get the **API base URL**, the **secret API key**, and the **API documentation** from the gateway.
2. Add `MOMO_GATEWAY_URL` and `MOMO_GATEWAY_KEY` in Vercel, then Redeploy.
3. Compare **`api/_gateway.js`** with their documentation. The three marked spots (the request address and fields, the reference field, the status field) should match their API.
4. Until then, enter the foundation's MoMo merchant numbers in **/admin → Settings → Mobile Money numbers**. Donors send to those numbers, and the gifts show as *pending* for staff to confirm.

---

## Prerendering (how pages reach Google, AI search and WhatsApp previews)

`npm run build` does three things, the same way as the Peacock Paints site:
1. `vite build`: the normal browser app.
2. `vite build --ssr src/entry-server.jsx`: a copy of the pages that can run in Node.
3. `node scripts/prerender.mjs`: reads the published content from Supabase, then writes a real HTML file for every public page (`dist/about/index.html`…) with its text, title, description, canonical address and share image already inside. The browser then attaches React to that HTML (hydration).

- **Not prerendered:** `/admin`, plus `/donate`, which gets the right title and share tags but starts empty because the form depends on the link's `?amount=`. Unknown addresses get `200.html`, an empty app shell marked noindex.
- **Share images:** WhatsApp needs JPG/PNG, so a page image `/images/x.webp` uses `/images/og/x.jpg` when it exists.
- **New stories or appeals** added in the dashboard work straight away, but they are only prerendered and added to the sitemap at the next deploy. Redeploy in Vercel after publishing one.
- `npm run build:spa` builds the plain app without prerendering, as a fallback.

## How payments work

| Tab | What the donor sees | Where it's recorded |
| --- | --- | --- |
| **Debit or credit card** | A card form opens on the page (powered by PayPal, no PayPal account needed) | `/api/paypal` captures the payment and records it as **completed** |
| **PayPal** | PayPal's secure window opens over the page, and the donor returns to the thank-you page | Same as card |
| **Monthly** (card or PayPal) | PayPal subscription; a plan for each amount is created automatically | First gift on sign-up, then each month through the webhook |
| **Mobile Money** | Enter the number, approve the prompt with your PIN, and the page confirms | `/api/momo` records the gift and updates it to completed or failed |
| **Bank transfer** | The bank details from Settings | Recorded as *pending* for staff to confirm |

Card details never touch our servers. PayPal handles them, and our server only checks the result with PayPal.

## Project map

| What | Where |
| --- | --- |
| Organisation details (name, phone, email, prices) | `src/config/site.js` |
| Starting content | `src/data/seed.js` (and in `supabase/setup.sql`) |
| Pages / components / dashboard | `src/pages/`, `src/components/`, `src/admin/` |
| Payment screens | `src/components/payments/` |
| Server functions (PayPal, MoMo, status) | `api/` (gateway connection: `api/_gateway.js`) |
| Database | `supabase/setup.sql` |
| Logo files | `public/brand/`, `public/images/mark.png` (the emblem), `public/favicon.png` |

## Still to confirm with the foundation
- **Domain:** which one to buy.
- **Dairy herd goal:** currently 20 cows ($16,000). Edit it in Dashboard → Appeals.
- **Contact details:** is +256 763 809794 on WhatsApp, and which email should be public? A new address on the new domain would look most professional.
- **Faith wording:** the site still describes the foundation as a Christian charity. Does that stay with the new name?
- **NGO registration number, social media links, and new photos.**
