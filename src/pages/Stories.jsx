import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PageHero, Markdown, Loading, ErrorNote, Lightbox } from '../components/ui.jsx'
import { GiveButton } from '../components/Layout.jsx'
import { listStories, getStory, listGallery } from '../lib/api.js'
import { useAsync, useDocumentTitle, preloaded } from '../lib/hooks.jsx'
import { StoryCard } from './Home.jsx'
import { ShareButtons } from './Campaign.jsx'
import NotFound from './NotFound.jsx'

export function Stories() {
  useDocumentTitle('Stories', 'News and stories from The Legacy of Love Global Foundation in Kiboga, Uganda.')
  const { data, loading, error } = useAsync(() => listStories(), [], preloaded('stories'))
  const [cat, setCat] = useState('All')
  const cats = useMemo(() => ['All', ...new Set((data || []).map((s) => s.category).filter(Boolean))], [data])
  const shown = (data || []).filter((s) => cat === 'All' || s.category === cat)
  return (
    <>
      <PageHero title="Stories from the home" intro="News, milestones and everyday moments from the children and team at The Legacy of Love Global Foundation." />
      <section className="section">
        <div className="wrap">
          <ErrorNote error={error} />
          {cats.length > 2 && (
            <div className="chips" role="tablist" aria-label="Filter stories">
              {cats.map((c) => <button key={c} role="tab" aria-selected={cat === c} className={`chip ${cat === c ? 'is-on' : ''}`} onClick={() => setCat(c)}>{c}</button>)}
            </div>
          )}
          {loading ? <Loading /> : shown.length ? (
            <div className="story-grid">{shown.map((s) => <StoryCard key={s.id} s={s} />)}</div>
          ) : <p className="empty">No stories here yet. Check back soon.</p>}
        </div>
      </section>
    </>
  )
}

export function Story() {
  const { slug } = useParams()
  const { data: s, loading, error } = useAsync(() => getStory(slug), [slug], preloaded('stories')?.find((x) => x.slug === slug))
  const more = useAsync(() => listStories(), [], preloaded('stories'))
  useDocumentTitle(s?.title || 'Story', s?.excerpt, s?.cover)
  if (loading) return <div className="wrap section"><Loading /></div>
  if (error) return <div className="wrap section"><ErrorNote error={error} /></div>
  if (!s || s.published === false) return <NotFound />
  const others = (more.data || []).filter((x) => x.slug !== slug).slice(0, 3)
  return (
    <>
      <article className="article">
        <header className="wrap article__head">
          <Link to="/stories" className="crumb">All stories</Link>
          <p className="story-card__meta">{s.category}{s.published_at ? `, ${new Date(s.published_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}` : ''}</p>
          <h1>{s.title}</h1>
          {s.excerpt && <p className="lead">{s.excerpt}</p>}
        </header>
        {s.cover && <img className="article__cover" src={s.cover} alt="" />}
        <div className="wrap article__body">
          <Markdown source={s.body} />
          {s.pdf_url && <p><a className="btn btn--ghost" href={s.pdf_url} target="_blank" rel="noreferrer">Download the PDF</a></p>}
          {Array.isArray(s.gallery) && s.gallery.length > 0 && <StoryGallery images={s.gallery} />}
          <aside className="article__give">
            <h2>Help write the next chapter</h2>
            <p>Your gift keeps children at The Legacy of Love Global Foundation fed, healthy and in school.</p>
            <GiveButton size="lg">Donate</GiveButton>
          </aside>
          <ShareButtons title={s.title} text={s.title} />
        </div>
      </article>
      {others.length > 0 && (
        <section className="section section--mist">
          <div className="wrap">
            <div className="section-head"><h2>More stories</h2></div>
            <div className="story-grid">{others.map((o) => <StoryCard key={o.id} s={o} />)}</div>
          </div>
        </section>
      )}
    </>
  )
}

function StoryGallery({ images }) {
  const [i, setI] = useState(null)
  const items = images.map((url) => ({ url, caption: '' }))
  return (
    <div className="mini-gallery">
      {items.map((it, n) => <button key={n} onClick={() => setI(n)} aria-label={`Open photo ${n + 1}`}><img src={it.url} alt="" loading="lazy" /></button>)}
      <Lightbox items={items} index={i} onClose={() => setI(null)} onIndex={setI} />
    </div>
  )
}

export function Gallery() {
  useDocumentTitle('Gallery', 'Photos of the children, team and programmes at The Legacy of Love Global Foundation.')
  const { data, loading, error } = useAsync(() => listGallery(), [], preloaded('gallery'))
  const [cat, setCat] = useState('All')
  const [idx, setIdx] = useState(null)
  const cats = useMemo(() => ['All', ...new Set((data || []).map((g) => g.category).filter(Boolean))], [data])
  const shown = (data || []).filter((g) => cat === 'All' || g.category === cat)
  return (
    <>
      <PageHero title="Life at The Legacy of Love Global Foundation" intro="Meals, lessons, celebrations and the first cows of our dairy herd." />
      <section className="section">
        <div className="wrap">
          <ErrorNote error={error} />
          <div className="chips" role="tablist" aria-label="Filter photos">
            {cats.map((c) => <button key={c} role="tab" aria-selected={cat === c} className={`chip ${cat === c ? 'is-on' : ''}`} onClick={() => setCat(c)}>{c}</button>)}
          </div>
          {loading ? <Loading /> : (
            <div className="masonry">
              {shown.map((g, i) => (
                <button key={g.id} className="masonry__item" onClick={() => setIdx(i)} aria-label={`Open photo: ${g.caption || 'photo'}`}>
                  <img src={g.thumb || g.url} alt={g.caption || ''} loading="lazy" />
                  {g.caption && <span>{g.caption}</span>}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
      <Lightbox items={shown} index={idx} onClose={() => setIdx(null)} onIndex={setIdx} />
    </>
  )
}
