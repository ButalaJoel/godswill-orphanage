import { Link } from 'react-router-dom'
import { PageHero } from '../components/ui.jsx'
import { GiveButton } from '../components/Layout.jsx'
import { useDocumentTitle } from '../lib/hooks.jsx'
import { SITE } from '../config/site.js'

export default function About() {
  useDocumentTitle('About us', 'A not-for-profit humanitarian organisation inspired by Christian values, serving vulnerable children, families and communities in Uganda.')
  // Vision, mission, values and objectives follow the Foundation's organisation profile.
  const values = [
    { title: 'Love and compassion', text: 'We meet every person with warmth, patience and care.' },
    { title: 'Human dignity and equality', text: 'Every person has equal worth, whatever their faith or background.' },
    { title: 'Integrity and transparency', text: 'We are honest about our work and open about how it is done.' },
    { title: 'Accountability and stewardship', text: 'Every gift is used carefully and reported on.' },
    { title: 'Safeguarding and respect', text: 'Children and vulnerable people are kept safe in everything we do.' },
    { title: 'Community participation', text: 'Communities help shape the work that serves them.' },
    { title: 'Sustainability and partnership', text: 'We build lasting change with partners, not short-term fixes.' },
  ]
  const objectives = [
    'Provide humanitarian relief and support to vulnerable people and families affected by poverty, emergencies or hardship.',
    'Promote access to education through learning materials, scholarships or bursaries using transparent criteria.',
    'Support healthcare awareness, access and referrals to qualified service providers.',
    'Promote child protection, safety, wellbeing and development in accordance with applicable law.',
    'Empower women, widows, young people and caregivers through skills training and livelihood opportunities.',
    'Support older persons and persons with disabilities and promote their inclusion.',
    'Promote food security, clean water, sanitation, shelter and sustainable community development.',
    'Build partnerships with communities, public institutions, charities, civil society and responsible donors.',
    'Promote volunteering, environmental responsibility and inclusive communities.',
    'Use all funds and assets solely for charitable purposes.',
  ]
  return (
    <>
      <PageHero title="We exist so no child grows up alone." intro="The Legacy of Love Global Foundation is a not-for-profit, non-partisan humanitarian organisation inspired by the Christian values of love, compassion, service and stewardship." image="/images/community-gathering.webp" />

      <section className="section">
        <div className="wrap split">
          <div className="measure">
            <h2>Our story</h2>
            <p className="lead">We serve vulnerable and underserved communities, welcoming people of all faiths and backgrounds without religious discrimination.</p>
            <p>Our work covers child protection, education support, healthcare access, poverty alleviation, women’s and youth empowerment, support for older persons and persons with disabilities, emergency relief, livelihoods and community development.</p>
            <p>Led by our founder, {SITE.founder}, we work first in Kiboga and Wakiso Districts in Uganda, and our long-term aim is to serve communities across Uganda and East Africa.</p>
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
            <p className="lead">A compassionate and inclusive world where every person can live with dignity, access essential services and pursue a safe, healthy and hopeful future.</p>
          </div>
          <div className="mv__item">
            <h2>Our mission</h2>
            <p className="lead">To transform lives and strengthen communities through accountable humanitarian assistance, education, healthcare access, child protection, poverty alleviation, empowerment and sustainable community development.</p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head"><h2>Our core values</h2></div>
          <div className="values">
            {values.map((v) => <div key={v.title} className="value"><h3>{v.title}</h3><p>{v.text}</p></div>)}
          </div>
        </div>
      </section>

      <section className="section section--mist">
        <div className="wrap">
          <div className="section-head"><h2>What we set out to do</h2></div>
          <ol className="objectives">
            {objectives.map((o) => <li key={o}>{o}</li>)}
          </ol>
        </div>
      </section>

      <section className="section">
        <div className="wrap split split--rev">
          <div className="measure">
            <h2>Where we work</h2>
            <p className="lead">{SITE.location}.</p>
            <p>We work in Kiboga and Wakiso Districts, where many families depend on small-scale farming. We work hand in hand with local health centres, schools and churches so that children are cared for within their own community, and we reach further on outreach, most recently in Burundi.</p>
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
