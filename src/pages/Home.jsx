import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { HandHeart, Church, Megaphone } from 'lucide-react'
import { GiveWidget, Herd, ProgressBar, Counter } from '../components/Giving.jsx'
import { GiveButton } from '../components/Layout.jsx'
import { ICONS } from '../components/ui.jsx'
import { programmes } from '../data/seed.js'
import { listCampaigns, listStories, listGallery } from '../lib/api.js'
import { useAsync, useDocumentTitle, useSettings } from '../lib/hooks.jsx'
import { SITE, money } from '../config/site.js'

const rise = (d = 0) => ({ initial: { opacity: 0, y: 28 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.8, delay: d, ease: [0.22, 1, 0.36, 1] } })

function Hero({ children }) {
  return (
    <section className="hero">
      <motion.img
        className="hero__img" src="/images/hero-sisters.webp" alt="Two smiling sisters at The Legacy of Love Global Foundation in Kiboga"
        initial={{ scale: 1.12 }} animate={{ scale: 1 }} transition={{ duration: 2.4, ease: [0.22, 1, 0.36, 1] }}
      />
      <div className="hero__shade" />
      <div className="wrap hero__in">
        <div className="hero__copy">
          <motion.h1 {...rise(0.1)}>A home, a meal and a future for every child in Kiboga.</motion.h1>
          <motion.p className="hero__lead" {...rise(0.3)}>
            The Legacy of Love Global Foundation cares for {children} orphans and vulnerable children in rural Uganda. Your gift keeps them fed, healthy and in school.
          </motion.p>
          <motion.div className="hero__links" {...rise(0.45)}>
            <Link to="/sponsor" className="btn btn--light">Sponsor a child</Link>
            <Link to="/about" className="hero__textlink">Our story</Link>
          </motion.div>
        </div>
        <motion.div className="hero__widget" initial={{ opacity: 0, y: 40, rotate: 1.5 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ duration: 0.9, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}>
          <GiveWidget idPrefix="hero" />
        </motion.div>
      </div>
    </section>
  )
}

function Facts({ children }) {
  const years = new Date().getFullYear() - SITE.founded
  return (
    <section className="facts" aria-label="At a glance">
      <div className="wrap facts__in">
        <div className="fact"><span className="fact__n"><Counter to={children} /></span><span className="fact__l">children in our care</span></div>
        <div className="fact"><span className="fact__n"><Counter to={years} /> years</span><span className="fact__l">serving Kiboga since {SITE.founded}</span></div>
        <div className="fact"><span className="fact__n">$38</span><span className="fact__l">sponsors a child for a month</span></div>
        <div className="fact"><span className="fact__n">$800</span><span className="fact__l">buys a dairy cow for the home</span></div>
      </div>
    </section>
  )
}

function Intro() {
  return (
    <section className="section intro">
      <div className="wrap intro__in">
        <div className="intro__photos">
          <img className="intro__p1" src="/images/team-with-children.webp" alt="The Legacy of Love team with the children" loading="lazy" />
          <img className="intro__p2" src="/images/smiling-friends-sm.webp" alt="Two friends laughing" loading="lazy" />
        </div>
        <div className="intro__text">
          <h2>Love that shows up every day.</h2>
          <p className="lead">We are a Christian charity founded in {SITE.founded} by {SITE.founder}, who grew up in Kiboga – Kyankwanzi, together with Ugandan children’s rights activists and professionals.</p>
          <p>We started to answer the growing needs of children orphaned by HIV/AIDS and others living in hard circumstances. Today we protect, feed and educate them, so they can enjoy their rights and grow to their full potential.</p>
          <blockquote className="pull">Giving life to those who will give love to others.</blockquote>
          <Link to="/about" className="btn btn--ghost">Read our story</Link>
        </div>
      </div>
    </section>
  )
}

function Programmes() {
  const [first, ...rest] = programmes
  const FirstIcon = ICONS[first.icon]
  return (
    <section className="section programmes-home">
      <div className="wrap">
        <div className="section-head">
          <h2>What your gift does</h2>
          <p className="lead">Five programmes, one goal: children who are safe, healthy and learning.</p>
        </div>
        <div className="prog-grid">
          <Link to={`/programmes#${first.slug}`} className="prog prog--feature">
            <img src={first.image} alt="" loading="lazy" />
            <div className="prog__body"><FirstIcon aria-hidden="true" /><h3>{first.title}</h3><p>{first.summary}</p></div>
          </Link>
          {rest.map((p) => {
            const I = ICONS[p.icon]
            return (
              <Link key={p.slug} to={`/programmes#${p.slug}`} className="prog">
                <I aria-hidden="true" />
                <h3>{p.title}</h3>
                <p>{p.summary}</p>
              </Link>
            )
          })}
        </div>
      </div>
    </section>
  )
}

function DairyBand({ campaign }) {
  if (!campaign) return null
  return (
    <section className="dairy-band">
      <div className="wrap dairy-band__in">
        <div className="dairy-band__art"><img src="/images/art-cow.webp" alt="" loading="lazy" /></div>
        <div className="dairy-band__body">
          <h2>{campaign.title}</h2>
          <p className="lead">One cow costs {money(campaign.unit_price || 800)} and produces about $100 of milk a month — food on the table today, and income that pays school fees for years.</p>
          {campaign.goal_amount ? <Herd raised={campaign.raised} unitPrice={campaign.unit_price || 800} goal={campaign.goal_amount} /> : null}
          <ProgressBar raised={campaign.raised} goal={campaign.goal_amount} label="Dairy herd appeal" />
          <div className="btn-row">
            <GiveButton size="lg" to={`/donate?campaign=${campaign.slug}&amount=800&frequency=once`}>Give a cow</GiveButton>
            <Link className="btn btn--light btn--lg" to={`/campaigns/${campaign.slug}`}>How the herd works</Link>
          </div>
        </div>
      </div>
    </section>
  )
}

function Sponsor() {
  return (
    <section className="section sponsor-band">
      <div className="wrap sponsor-band__in">
        <div className="sponsor-band__text">
          <h2>Walk with one child through school.</h2>
          <p className="lead">For {money(SITE.sponsorshipMonthly)} a month you keep a child in class, fed and cared for — and you get to watch them grow.</p>
          <ol className="steps">
            <li><strong>Choose to sponsor</strong><span>Pick a child or let us match you with one who is waiting.</span></li>
            <li><strong>Give monthly</strong><span>{money(SITE.sponsorshipMonthly)} covers school, meals and care. Cancel any time.</span></li>
            <li><strong>Hear how they’re doing</strong><span>Receive photos and updates through the year.</span></li>
          </ol>
          <GiveButton size="lg" to="/sponsor">Sponsor a child</GiveButton>
        </div>
        <img className="sponsor-band__img" src="/images/caregiver-and-baby.webp" alt="A caregiver holding a baby at The Legacy of Love Global Foundation" loading="lazy" />
      </div>
    </section>
  )
}

function PhotoRibbon({ items }) {
  if (!items?.length) return null
  const row = items.slice(0, 12)
  return (
    <section className="ribbon" aria-label="Photos from the home">
      <div className="ribbon__track">
        {[...row, ...row].map((g, i) => (
          <img key={i} src={g.thumb || g.url} alt={i < row.length ? g.caption : ''} aria-hidden={i >= row.length} loading="lazy" />
        ))}
      </div>
      <div className="wrap ribbon__cta"><Link to="/gallery" className="btn btn--ghost">See the gallery</Link></div>
    </section>
  )
}

function Stories({ items }) {
  if (!items?.length) return null
  return (
    <section className="section">
      <div className="wrap">
        <div className="section-head section-head--row">
          <h2>Stories from the home</h2>
          <Link to="/stories" className="btn btn--ghost btn--sm">All stories</Link>
        </div>
        <div className="story-grid">
          {items.slice(0, 3).map((s) => <StoryCard key={s.id} s={s} />)}
        </div>
      </div>
    </section>
  )
}

export function StoryCard({ s }) {
  return (
    <article className="story-card">
      <Link to={`/stories/${s.slug}`} className="story-card__link">
        <div className="story-card__img"><img src={s.cover} alt="" loading="lazy" /></div>
        <div className="story-card__body">
          <p className="story-card__meta">{s.category}{s.published_at ? `, ${new Date(s.published_at).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}` : ''}</p>
          <h3>{s.title}</h3>
          <p>{s.excerpt}</p>
        </div>
      </Link>
    </article>
  )
}

function WaysToHelp() {
  const ways = [
    { icon: HandHeart, title: 'Volunteer', body: 'Teach, cook, build or care alongside our team in Kiboga.', to: '/get-involved#volunteer', cta: 'Apply to volunteer' },
    { icon: Church, title: 'Partner with us', body: 'Churches, schools and businesses can adopt a programme or appeal.', to: '/get-involved#partner', cta: 'Start a partnership' },
    { icon: Megaphone, title: 'Spread the word', body: 'Share our appeals with friends, family and your congregation.', to: '/get-involved#share', cta: 'Ways to share' },
  ]
  return (
    <section className="section section--mist">
      <div className="wrap">
        <div className="section-head"><h2>More ways to help</h2></div>
        <div className="ways">
          {ways.map((w) => (
            <Link key={w.title} to={w.to} className="way">
              <w.icon aria-hidden="true" />
              <h3>{w.title}</h3>
              <p>{w.body}</p>
              <span className="way__cta">{w.cta}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}

export default function Home() {
  useDocumentTitle(null, 'The Legacy of Love Global Foundation cares for 110 orphans and vulnerable children in Kiboga, Uganda. Donate, sponsor a child or give a dairy cow.')
  const { settings } = useSettings()
  const children = settings?.children_in_care || 110
  const camps = useAsync(() => listCampaigns(), [])
  const stories = useAsync(() => listStories(), [])
  const gallery = useAsync(() => listGallery(), [])
  const dairy = camps.data?.find((c) => c.slug === 'dairy-herd') || camps.data?.find((c) => c.featured)
  return (
    <>
      <Hero children={children} />
      <Facts children={children} />
      <Intro />
      <Programmes />
      <DairyBand campaign={dairy} />
      <Sponsor />
      <PhotoRibbon items={gallery.data} />
      <Stories items={stories.data} />
      <WaysToHelp />
    </>
  )
}
