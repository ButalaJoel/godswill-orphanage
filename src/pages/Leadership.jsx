import { Link } from 'react-router-dom'
import { PageHero, Loading } from '../components/ui.jsx'
import { GiveButton } from '../components/Layout.jsx'
import { listTeam } from '../lib/api.js'
import { useAsync, useDocumentTitle, preloaded } from '../lib/hooks.jsx'
import { SITE } from '../config/site.js'

const initials = (name = '') => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()

export default function Leadership() {
  useDocumentTitle('Our leadership', `Meet the leadership team of ${SITE.name}, a humanitarian organisation inspired by Christian values, serving vulnerable children and communities in Uganda.`)
  const { data, loading } = useAsync(() => listTeam(), [], preloaded('team'))
  const [lead, ...rest] = data || []

  return (
    <>
      <PageHero
        title="Our leadership"
        intro={`The team that guides ${SITE.name}: setting direction, running our programmes, bringing health care to the children and communities we serve, and keeping every gift accountable.`}
      />

      <section className="section">
        <div className="wrap">
          {loading ? <Loading /> : (
            <>
              {lead && (
                <article className="leader leader--lead">
                  <Portrait person={lead} />
                  <div className="leader__body">
                    <p className="leader__role">{lead.role}</p>
                    <h2>{lead.name}</h2>
                    {lead.title && <p className="leader__title">{lead.title}</p>}
                    <p className="lead">{lead.bio}</p>
                  </div>
                </article>
              )}
              {rest.length > 0 && (
                <div className="leaders">
                  {rest.map((p) => (
                    <article key={p.id} className="leader">
                      <Portrait person={p} />
                      <div className="leader__body">
                        <p className="leader__role">{p.role}</p>
                        <h3>{p.name}</h3>
                        {p.title && <p className="leader__title">{p.title}</p>}
                        <p>{p.bio}</p>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </>
          )}
          <figure className="outreach-photo">
            <img src="/images/burundi-outreach-team.webp" alt="The Legacy of Love Global Foundation team with partners on an outreach in Burundi" loading="lazy" width="1600" height="1200" />
            <figcaption>Our team with partners on an outreach in Burundi.</figcaption>
          </figure>
        </div>
      </section>

      <section className="section section--mist">
        <div className="wrap measure-center">
          <h2>Work with our team</h2>
          <p className="lead">Churches, schools, health professionals and businesses can partner with us on education, health and community projects.</p>
          <div className="btn-row center">
            <Link className="btn btn--ghost" to="/get-involved#partner">Partner with us</Link>
            <GiveButton>Support our work</GiveButton>
          </div>
        </div>
      </section>
    </>
  )
}

function Portrait({ person }) {
  return person.photo
    ? <img className="leader__photo" src={person.photo} alt={`${person.name}, ${person.role}`} loading="lazy" />
    : <div className="leader__photo leader__photo--initials" aria-hidden="true"><span>{initials(person.name)}</span></div>
}
