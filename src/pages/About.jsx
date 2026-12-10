import { Link } from 'react-router-dom'
import { PageHero } from '../components/ui.jsx'
import { GiveButton } from '../components/Layout.jsx'
import { useDocumentTitle } from '../lib/hooks.jsx'
import { SITE } from '../config/site.js'

export default function About() {
  useDocumentTitle('About us', 'A Christian charity founded in 2016 to care for orphans and vulnerable children in Kiboga, Uganda.')
  const values = [
    { title: 'Faith', text: 'We are a Christian home. We share God’s love through how we care for every child, whatever their background.' },
    { title: 'Justice', text: 'Every child has rights — to safety, food, health and school. We stand up for them.' },
    { title: 'Compassion', text: 'We meet children where they are, with patience, warmth and dignity.' },
    { title: 'Community', text: 'We work with local families, churches, schools and health centres, so children grow up rooted at home.' },
  ]
  return (
    <>
      <PageHero title="We exist so no child grows up alone." intro="The Legacy of Love Global Foundation is a Christian charity protecting, feeding and educating orphans and vulnerable children in rural Uganda." image="/images/community-gathering.webp" />

      <section className="section">
        <div className="wrap split">
          <div className="measure">
            <h2>Our story</h2>
            <p className="lead">We were founded in {SITE.founded} by {SITE.founder}, who grew up in Kiboga – Kyankwanzi, together with a group of Ugandan Christian children’s rights activists and professionals.</p>
            <p>The Legacy of Love Global Foundation was formed to answer the ever-increasing needs of HIV/AIDS orphans and other vulnerable children living in difficult circumstances. We exist to protect, care for and enable these children to enjoy their rights while living to their full potential.</p>
            <p>We teach the ways of God through justice and compassion — giving life to those who will one day give love to others.</p>
          </div>
          <figure className="about-logo">
            <img src="/brand/legacy-of-love-logo.png" alt="The Legacy of Love Global Foundation logo: caring hands holding a globe and a heart with three children" loading="lazy" />
          </figure>
        </div>
      </section>

      <section className="section section--mist">
        <div className="wrap mv">
          <div className="mv__item">
            <h2>Our vision</h2>
            <p className="lead">Every orphan and vulnerable child has access to quality education, shelter and the basic needs of life.</p>
          </div>
          <div className="mv__item">
            <h2>Our mission</h2>
            <p className="lead">To show the love of God by transforming the lives of impoverished children and their communities in Kiboga District — raising funds and awareness, and inspiring people to give sacrificially.</p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head"><h2>What guides us</h2></div>
          <div className="values">
            {values.map((v) => <div key={v.title} className="value"><h3>{v.title}</h3><p>{v.text}</p></div>)}
          </div>
        </div>
      </section>

      <section className="section section--mist">
        <div className="wrap split split--rev">
          <div className="measure">
            <h2>Where we work</h2>
            <p className="lead">{SITE.location}.</p>
            <p>Kiboga is a rural district in central Uganda where many families depend on small-scale farming. We work hand in hand with local health centres, schools and churches so that children are cared for within their own community.</p>
            <div className="btn-row">
              <GiveButton>Support our work</GiveButton>
              <Link className="btn btn--ghost" to="/contact">Visit or contact us</Link>
            </div>
          </div>
          <div className="map-frame">
            <iframe title="Map showing Lwamata, Kiboga District, Uganda" loading="lazy" src="https://www.openstreetmap.org/export/embed.html?bbox=31.70%2C0.80%2C31.94%2C0.98&layer=mapnik&marker=0.8875%2C31.8192" />
          </div>
        </div>
      </section>
    </>
  )
}
