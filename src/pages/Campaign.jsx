import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { ChevronDown, Share2, Copy, Check } from 'lucide-react'
import { GiveWidget, Herd, ProgressBar } from '../components/Giving.jsx'
import { Markdown, Loading, ErrorNote } from '../components/ui.jsx'
import { getCampaign, listStories } from '../lib/api.js'
import { useAsync, useDocumentTitle, preloaded } from '../lib/hooks.jsx'
import { SITE, money } from '../config/site.js'
import { StoryCard } from './Home.jsx'
import NotFound from './NotFound.jsx'

export function ShareButtons({ title, text, url: shareUrl }) {
  const [copied, setCopied] = useState(false)
  const { pathname } = useLocation()
  // Built from the site address so the prerendered page and the browser produce the same links.
  const url = shareUrl || String(SITE.url).replace(/\/$/, '') + pathname
  const enc = encodeURIComponent
  // The phone's own share sheet is only known in the browser, so it appears after the first render.
  const [native, setNative] = useState(false)
  useEffect(() => { setNative(typeof navigator !== 'undefined' && !!navigator.share) }, [])
  return (
    <div className="share">
      {native && <button className="btn btn--ghost btn--sm" onClick={() => navigator.share({ title, text, url }).catch(() => {})}><Share2 size={16} /> Share</button>}
      <a className="btn btn--ghost btn--sm" href={`https://wa.me/?text=${enc(`${text} ${url}`)}`} target="_blank" rel="noreferrer">WhatsApp</a>
      <a className="btn btn--ghost btn--sm" href={`https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`} target="_blank" rel="noreferrer">Facebook</a>
      <a className="btn btn--ghost btn--sm" href={`https://x.com/intent/post?text=${enc(text)}&url=${enc(url)}`} target="_blank" rel="noreferrer">X</a>
      <button className="btn btn--ghost btn--sm" onClick={() => { navigator.clipboard?.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000) }) }}>
        {copied ? <><Check size={16} /> Link copied</> : <><Copy size={16} /> Copy link</>}
      </button>
    </div>
  )
}

function Faq({ items }) {
  const [open, setOpen] = useState(0)
  if (!items?.length) return null
  return (
    <div className="faq">
      <h2>Questions</h2>
      {items.map((f, i) => (
        <div key={i} className={`faq__item ${open === i ? 'is-open' : ''}`}>
          <button aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
            <span>{f.q}</span><ChevronDown aria-hidden="true" />
          </button>
          <div className="faq__a" hidden={open !== i}><p>{f.a}</p></div>
        </div>
      ))}
    </div>
  )
}

export default function Campaign() {
  const { slug } = useParams()
  const { data: c, loading, error } = useAsync(() => getCampaign(slug), [slug], preloaded('campaignsAll')?.find((x) => x.slug === slug))
  const related = useAsync(() => listStories(), [], preloaded('stories'))
  useDocumentTitle(c?.title || 'Appeal', c?.summary, c?.image)
  if (loading) return <div className="wrap section"><Loading /></div>
  if (error) return <div className="wrap section"><ErrorNote error={error} /></div>
  if (!c) return <NotFound />
  const isDairy = c.unit_label === 'cow'
  const stories = (related.data || []).filter((s) => isDairy ? s.category === 'Dairy' : true).slice(0, 3)
  return (
    <>
      <section className="campaign-hero">
        <div className="wrap campaign-hero__in">
          <div className="campaign-hero__text">
            <Link to="/campaigns" className="crumb">All appeals</Link>
            <h1>{c.title}</h1>
            <p className="lead">{c.summary}</p>
            {isDairy && c.goal_amount ? <Herd raised={c.raised} unitPrice={c.unit_price || 800} goal={c.goal_amount} /> : null}
            <ProgressBar raised={c.raised} goal={c.goal_amount} label={c.title} />
          </div>
          <div className="campaign-hero__widget">
            <GiveWidget
              campaign={c.slug} idPrefix="camp"
              title={isDairy ? 'Give towards a cow' : 'Give to this appeal'}
              defaultAmount={isDairy ? 800 : 38} defaultFrequency="once"
            />
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap campaign-body">
          <div className="campaign-body__main">
            {c.art && <img className="campaign-body__art" src={c.art} alt="" loading="lazy" />}
            <Markdown source={c.body} />
            {isDairy && (
              <div className="cow-math">
                <div><span className="cow-math__n">{money(c.unit_price || 800)}</span><span>buys one dairy cow</span></div>
                <div><span className="cow-math__n">~$100</span><span>of milk every month</span></div>
                <div><span className="cow-math__n">1 child</span><span>supported for a year by each cow</span></div>
              </div>
            )}
            <Faq items={c.faqs} />
            <h2 className="share-title">Share this appeal</h2>
            <ShareButtons title={c.title} text={`${c.title} — help The Legacy of Love Global Foundation in Kiboga, Uganda.`} />
          </div>
          {c.image && <img className="campaign-body__photo" src={c.image} alt="" loading="lazy" />}
        </div>
      </section>

      {stories.length > 0 && (
        <section className="section section--mist">
          <div className="wrap">
            <div className="section-head"><h2>Read more</h2></div>
            <div className="story-grid">{stories.map((s) => <StoryCard key={s.id} s={s} />)}</div>
          </div>
        </section>
      )}
    </>
  )
}
