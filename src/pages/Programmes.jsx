import { Link } from 'react-router-dom'
import { PageHero, ICONS, ErrorNote, Loading } from '../components/ui.jsx'
import { GiveButton } from '../components/Layout.jsx'
import { ProgressBar } from '../components/Giving.jsx'
import { programmes } from '../data/seed.js'
import { listCampaigns } from '../lib/api.js'
import { useAsync, useDocumentTitle, preloaded } from '../lib/hooks.jsx'

export default function Programmes() {
  useDocumentTitle('What we do', 'Nutrition, education, health, women empowerment and capacity building in Kiboga, Uganda.')
  return (
    <>
      <PageHero title="What we do" intro="Five programmes working together, so children are fed, healthy, learning and surrounded by families who can support them." image="/images/children-eating.webp" />
      <nav className="wrap jump" aria-label="Programmes">
        {programmes.map((p) => <a key={p.slug} href={`#${p.slug}`}>{p.title}</a>)}
      </nav>
      <div className="programme-list">
        {programmes.map((p, i) => {
          const I = ICONS[p.icon]
          return (
            <section id={p.slug} key={p.slug} className={`programme ${i % 2 ? 'programme--rev' : ''}`}>
              <div className="wrap programme__in">
                <img src={p.image} alt="" loading="lazy" />
                <div className="programme__text">
                  <I className="programme__icon" aria-hidden="true" />
                  <h2>{p.title}</h2>
                  <p className="lead">{p.summary}</p>
                  <p>{p.body}</p>
                  {p.slug === 'education'
                    ? <GiveButton to="/sponsor">Sponsor a child</GiveButton>
                    : <GiveButton to={`/donate?designation=${encodeURIComponent(p.title)}`}>Support {p.title.toLowerCase()}</GiveButton>}
                </div>
              </div>
            </section>
          )
        })}
      </div>
    </>
  )
}

export function Campaigns() {
  useDocumentTitle('Appeals', 'Current fundraising appeals at The Legacy of Love Global Foundation.')
  const { data, loading, error } = useAsync(() => listCampaigns(), [], preloaded('campaigns'))
  return (
    <>
      <PageHero title="Current appeals" intro="Specific needs you can help meet right now. Every gift is used for the appeal you choose." />
      <section className="section">
        <div className="wrap">
          <ErrorNote error={error} />
          {loading ? <Loading /> : (
            <div className="campaign-grid">
              {data?.map((c) => (
                <article key={c.id} className="campaign-card">
                  <Link to={`/campaigns/${c.slug}`} className="campaign-card__img"><img src={c.image || '/images/happy-faces.webp'} alt="" loading="lazy" /></Link>
                  <div className="campaign-card__body">
                    <h2><Link to={`/campaigns/${c.slug}`}>{c.title}</Link></h2>
                    <p>{c.summary}</p>
                    <ProgressBar raised={c.raised} goal={c.goal_amount} label={c.title} />
                    <div className="btn-row">
                      <GiveButton to={`/donate?campaign=${c.slug}`}>Give to this appeal</GiveButton>
                      <Link className="btn btn--ghost" to={`/campaigns/${c.slug}`}>Learn more</Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  )
}
