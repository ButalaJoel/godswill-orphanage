import { PageHero, MessageForm, Loading } from '../components/ui.jsx'
import { GiveButton } from '../components/Layout.jsx'
import { listChildren } from '../lib/api.js'
import { useAsync, useDocumentTitle, preloaded } from '../lib/hooks.jsx'
import { SITE, money } from '../config/site.js'
import { BookOpen, Soup, HeartPulse, Shirt } from 'lucide-react'

export default function Sponsor() {
  useDocumentTitle('Sponsor a child', `Sponsor a child at The Legacy of Love Global Foundation for ${money(SITE.sponsorshipMonthly)} a month.`, '/images/caregiver-and-baby.webp')
  const { data: kids, loading } = useAsync(() => listChildren(), [], preloaded('children'))
  const monthly = SITE.sponsorshipMonthly
  const waiting = (kids || []).filter((k) => k.status !== 'sponsored')
  return (
    <>
      <PageHero title={`${money(monthly)} a month. One child. A whole future.`} intro="Sponsorship keeps a child at The Legacy of Love Global Foundation in school, fed and cared for — and connects you to their story as they grow." image="/images/classroom.webp">
        <div className="btn-row"><GiveButton size="lg" to={`/donate?frequency=monthly&amount=${monthly}&designation=Child%20sponsorship`}>Sponsor a child now</GiveButton></div>
      </PageHero>

      <section className="section">
        <div className="wrap">
          <div className="section-head"><h2>What your {money(monthly)} covers</h2></div>
          <div className="covers">
            <div><BookOpen aria-hidden="true" /><h3>School</h3><p>Fees, books and supplies so they can attend — and stay in — school.</p></div>
            <div><Soup aria-hidden="true" /><h3>Meals</h3><p>Balanced, regular meals that give them energy to learn.</p></div>
            <div><HeartPulse aria-hidden="true" /><h3>Health</h3><p>Care through our partner health centres when they need it.</p></div>
            <div><Shirt aria-hidden="true" /><h3>Daily care</h3><p>Clothing, shelter and caring adults who know them by name.</p></div>
          </div>
        </div>
      </section>

      <section className="section section--mist">
        <div className="wrap">
          <div className="section-head">
            <h2>{waiting.length ? 'Children waiting for a sponsor' : 'We’ll match you with a child'}</h2>
            <p className="lead measure">
              {waiting.length
                ? 'Choose a child to sponsor. To protect them, we only share first names and general details online.'
                : `${SITE.shortName} cares for over 100 children. Start your sponsorship and our team will introduce you to the child you’re supporting.`}
            </p>
          </div>
          {loading ? <Loading /> : waiting.length ? (
            <div className="kids">
              {waiting.map((k) => (
                <article key={k.id} className="kid">
                  {k.photo && <img src={k.photo} alt={`${k.first_name}`} loading="lazy" />}
                  <div className="kid__body">
                    <h3>{k.first_name}{k.age ? `, ${k.age}` : ''}</h3>
                    {k.bio && <p>{k.bio}</p>}
                    <GiveButton to={`/donate?frequency=monthly&amount=${monthly}&child=${k.id}&designation=${encodeURIComponent('Sponsorship: ' + k.first_name)}`}>Sponsor {k.first_name}</GiveButton>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="match">
              <img className="match__photo" src="/images/caregiver-and-baby-sm.webp" alt="A caregiver holding a baby in our care" width="220" height="220" loading="lazy" />
              <div>
                <h3>Start with {money(monthly)} a month</h3>
                <p>Set up your monthly gift with PayPal. We’ll email you within a week with your child’s first name, photo and story.</p>
                <GiveButton size="lg" to={`/donate?frequency=monthly&amount=${monthly}&designation=Child%20sponsorship`}>Become a sponsor</GiveButton>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="section">
        <div className="wrap split">
          <div className="measure">
            <h2>Prefer to talk first?</h2>
            <p className="lead">Tell us a little about yourself and we’ll be in touch to answer your questions — whether you’re sponsoring alone, as a family or as a church group.</p>
            <p className="muted">Child safeguarding comes first. We never publish children’s surnames or exact locations, and all visits are arranged through our team.</p>
          </div>
          <div className="card-form">
            <MessageForm
              kind="sponsorship"
              submitLabel="Ask about sponsorship"
              success="Thank you! Our sponsorship team will contact you soon."
              fields={[
                [{ name: 'name', label: 'Your name', required: true, autoComplete: 'name' }, { name: 'email', label: 'Email', type: 'email', required: true, autoComplete: 'email' }],
                [{ name: 'phone', label: 'Phone or WhatsApp', type: 'tel', autoComplete: 'tel' }, { name: 'sponsor_type', label: 'Sponsoring as', type: 'select', options: ['An individual', 'A family', 'A church or group', 'A business'], required: true }],
                { name: 'message', label: 'Anything you’d like us to know', type: 'textarea' },
              ]}
            />
          </div>
        </div>
      </section>
    </>
  )
}
