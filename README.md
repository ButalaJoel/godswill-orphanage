# God's Will Orphanage — website + staff dashboard

React (Vite) website and staff dashboard for God's Will Orphanage and Charity Organisation
(www.godswillafrica.org). It replaces the old WordPress / Beaver Builder site.

The site runs right away in **demo mode**: seed content, and the dashboard saves to the browser.
Add the Supabase keys and it switches to the real database automatically.

## Run it

```powershell
npm install
npm run dev        # http://localhost:5173  ·  dashboard at /admin
npm run build      # production build in dist/
```

## What's inside

| Area | Path |
| --- | --- |
| Organisation config (name, phone, email, PayPal, prices) | `src/config/site.js` |
| Seed content from the old site (programmes, appeals, stories, gallery) | `src/data/seed.js` |
| Data layer (Supabase or demo mode) | `src/lib/api.js` |
| Public pages | `src/pages/` |
| Shared components (header, footer, give widget, herd, forms) | `src/components/` |
| Staff dashboard | `src/admin/` |
| Styles (tokens in `base.css`) | `src/styles/` |
| Database schema, seed, PayPal function | `supabase/` |
| Optimised photos from the old site (WebP, full and `-sm`) | `public/images/` |

### Public site
Home, About, What we do, Appeals (dairy herd with a live herd counter and progress bar), Sponsor a child,
Stories, Gallery (with filters and a lightbox), Get involved (volunteer and partner forms), Contact, Donate, Thank you, and Privacy.
Old WordPress URLs redirect to the new pages (`/our-dairy-farming-initiative`, the old post URLs, and `/blog`).

### Donate flow
- Choose once or monthly, pick a preset amount (each shows its impact) or enter your own, and choose which appeal it goes to.
- **PayPal**: if `VITE_PAYPAL_CLIENT_ID` is set, PayPal Smart Buttons appear (PayPal account or card). If it isn't set, the button opens the existing PayPal.me link and the gift is logged as *pending* so staff can confirm it.
- **Mobile Money**: right now the page shows the numbers from Dashboard → Settings, or "call/WhatsApp us" if none are entered. Once the MTN/Airtel API keys arrive, set `VITE_MOMO_GATEWAY_URL` and connect the gateway in `src/pages/Donate.jsx` (search for `mobileMoneyEnabled`).
- **Bank transfer**: shows the details from Settings.

### Dashboard (`/admin`)
- **Overview**: totals, a 12-month chart, recent gifts, appeal progress and new messages.
- **Donations**: search and filter, change status, record cash/bank/MoMo gifts, export CSV.
- **Appeals**: create and edit appeals (goal, cost per item, photo, FAQs, featured on home).
- **Stories**: write posts with a cover, photo gallery and an optional PDF (newsletters). Drafts or published.
- **Gallery**: bulk upload. Photos are resized to WebP in the browser before upload.
- **Sponsorship**: child profiles, first name only (safeguarding). Sponsor details stay private.
- **Inbox**: contact, sponsorship, volunteer and partner messages, with reply by email or WhatsApp, archive and an unread badge.
- **Subscribers**: newsletter list, copy all emails, export CSV.
- **Settings**: announcement bar, number of children, gift amounts and their impact text, PayPal monthly plans, MoMo numbers, bank details.

## Go live (free tiers)

### 1. Supabase
1. Create a project at supabase.com.
2. In the SQL Editor, run `supabase/schema.sql` and then `supabase/seed.sql`.
3. Under Authentication → Providers → Email, **turn off "Allow new users to sign up"**.
4. Under Authentication → Users → Add user, add each staff member. Then run:
   `insert into staff (user_id, email) values ('<user uuid>', 'name@email.com');`
5. Copy the Project URL and anon key into `.env` (see `.env.example`).

### 2. PayPal (needs a PayPal **Business** account)
1. At developer.paypal.com → Apps & Credentials → Live, create an app and copy its **Client ID** and **Secret**.
2. Put `VITE_PAYPAL_CLIENT_ID=<client id>` in `.env` (and in Vercel).
3. Deploy the secure capture function so amounts can't be faked:
   ```
   npx supabase functions deploy paypal --no-verify-jwt
   npx supabase secrets set PAYPAL_CLIENT_ID=... PAYPAL_SECRET=... PAYPAL_ENV=live
   ```
4. Optional, for automatic monthly gifts: in PayPal create a subscription **plan** for each monthly amount (e.g. $38), then paste the Plan IDs in Dashboard → Settings → PayPal monthly plans.

### 3. Vercel + domain
1. Push to GitHub and import the repo in Vercel. `vercel.json` already handles page routing and image caching.
2. Add the `VITE_*` environment variables in Vercel.
3. Point `godswillafrica.org` at Vercel (Domains → add → update DNS at the registrar).

## Confirm with the orphanage before launch
- **Dairy herd goal**: currently 20 cows ($16,000). Change it in Dashboard → Appeals.
- **Contact details**: phone +256 763 809794 (is it on WhatsApp?), and which email to show. The old site listed both a Gmail address and `info@godswill-orpch.org`.
- **Sponsorship promise**: the site says sponsors get their child's first name, photo and story within a week, plus updates through the year.
- **Volunteer safeguarding checks and photo consent**: both are mentioned on the Get involved and Privacy pages.
- **NGO registration number**: add it to the footer once known (it builds donor trust).
- **Social links**: add them in `src/config/site.js` → `social`.
- **More photos**: the old site had 37. More recent photos of the children, the cows and the team will make a big difference.
