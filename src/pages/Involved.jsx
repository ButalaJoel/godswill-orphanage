import { Link } from 'react-router-dom'
import { Phone, Mail, MapPin, MessageCircle } from 'lucide-react'
import { PageHero, MessageForm } from '../components/ui.jsx'
import { ShareButtons } from './Campaign.jsx'
import { useDocumentTitle } from '../lib/hooks.jsx'
import { SITE } from '../config/site.js'

export function GetInvolved() {
  useDocumentTitle('Get involved', 'Volunteer, partner or fundraise with The Legacy of Love Global Foundation.')
  return (
    <>
      <PageHero title="Give your time, voice and skills" intro="Money is only one way to help. Volunteers, partners and advocates keep The Legacy of Love Global Foundation growing." image="/images/volunteers-and-children.webp" />

      <section id="volunteer" className="section">
        <div className="wrap split">
          <div className="measure">
            <h2>Volunteer in Kiboga</h2>
            <p className="lead">Join us on the ground for hands-on work that makes a difference.</p>
            <p>We welcome teachers, nurses, builders, farmers and anyone with a heart for children. Tell us what you’d like to do and when you could come, and our team will be in touch.</p>
            <p className="muted">All volunteers working with children go through our safeguarding checks.</p>
          </div>
          <div className="card-form">
            <MessageForm
              kind="volunteer"
              submitLabel="Apply to volunteer"
              success="Thank you for offering your time! We’ll contact you about next steps."
              fields={[
                [{ name: 'name', label: 'Full name', required: true, autoComplete: 'name' }, { name: 'email', label: 'Email', type: 'email', required: true, autoComplete: 'email' }],
                [{ name: 'phone', label: 'Phone or WhatsApp', type: 'tel', autoComplete: 'tel' }, { name: 'country', label: 'Country', autoComplete: 'country-name' }],
                [{ name: 'skills', label: 'How would you like to help?', type: 'select', required: true, options: ['Teaching', 'Health care', 'Farming and dairy', 'Building and repairs', 'Childcare', 'Fundraising', 'Something else'] }, { name: 'dates', label: 'When could you come?', placeholder: 'e.g. June–July 2027' }],
                { name: 'message', label: 'Tell us about yourself', type: 'textarea', required: true },
              ]}
            />
          </div>
        </div>
      </section>

      <section id="partner" className="section section--mist">
        <div className="wrap split split--rev">
          <div className="measure">
            <h2>Partner with us</h2>
            <p className="lead">Churches, schools, businesses and foundations can adopt a programme, fund an appeal or run a giving campaign.</p>
            <ul className="ticks">
              <li>Fund a dairy cow as a congregation or team</li>
              <li>Sponsor a class of children through school</li>
              <li>Support the feeding or health programme</li>
              <li>Organise a fundraiser or mission visit</li>
            </ul>
          </div>
          <div className="card-form">
            <MessageForm
              kind="partner"
              submitLabel="Start a partnership"
              success="Thank you! We’ll be in touch to talk about partnering."
              fields={[
                [{ name: 'name', label: 'Your name', required: true, autoComplete: 'name' }, { name: 'organisation', label: 'Organisation', required: true, autoComplete: 'organization' }],
                [{ name: 'email', label: 'Email', type: 'email', required: true, autoComplete: 'email' }, { name: 'phone', label: 'Phone', type: 'tel', autoComplete: 'tel' }],
                { name: 'message', label: 'What would you like to do together?', type: 'textarea', required: true },
              ]}
            />
          </div>
        </div>
      </section>

      <section id="share" className="section">
        <div className="wrap measure-center">
          <h2>Spread the word</h2>
          <p className="lead">Awareness is key. Share The Legacy of Love Global Foundation with your friends, family and church — every share can lead to a meal, a school term or a cow.</p>
          <ShareButtons title="The Legacy of Love Global Foundation" text="The Legacy of Love Global Foundation cares for more than 100 orphans in Uganda. Help them here:" url={SITE.url} />
        </div>
      </section>
    </>
  )
}

export function Contact() {
  useDocumentTitle('Contact us', 'Contact The Legacy of Love Global Foundation in Kiboga, Uganda.')
  return (
    <>
      <PageHero title="Let’s talk" intro="Questions about giving, sponsoring, visiting or partnering — we’d love to hear from you." />
      <section className="section">
        <div className="wrap split">
          <div>
            <ul className="contact-list">
              <li><Phone aria-hidden="true" /><div><strong>Call us</strong><a href={SITE.contact.phoneHref}>{SITE.contact.phone}</a></div></li>
              <li><MessageCircle aria-hidden="true" /><div><strong>WhatsApp</strong><a href={`https://wa.me/${SITE.contact.whatsapp}`} target="_blank" rel="noreferrer">Message us on WhatsApp</a></div></li>
              <li><Mail aria-hidden="true" /><div><strong>Email</strong><a href={`mailto:${SITE.contact.email}`}>{SITE.contact.email}</a></div></li>
              <li><MapPin aria-hidden="true" /><div><strong>Visit</strong><span>{SITE.location}</span><span>{SITE.poBox}</span><small className="muted">Visits are by appointment — please contact us first.</small></div></li>
            </ul>
            <p className="muted">Looking to give? <Link to="/donate">Go to the donation page</Link>.</p>
          </div>
          <div className="card-form">
            <h2 className="card-form__title">Send us a message</h2>
            <MessageForm
              kind="contact"
              fields={[
                [{ name: 'name', label: 'Name', required: true, autoComplete: 'name' }, { name: 'email', label: 'Email', type: 'email', required: true, autoComplete: 'email' }],
                { name: 'phone', label: 'Mobile number', type: 'tel', autoComplete: 'tel' },
                { name: 'message', label: 'Message', type: 'textarea', required: true },
              ]}
            />
          </div>
        </div>
      </section>
    </>
  )
}

export function Privacy() {
  useDocumentTitle('Privacy')
  return (
    <>
      <PageHero title="Privacy" intro="How we handle your information." />
      <section className="section">
        <div className="wrap measure prose">
          <h2>What we collect</h2>
          <p>When you donate, subscribe or contact us, we store the details you give us — such as your name, email, phone number and message — so we can thank you, send receipts and reply.</p>
          <h2>Payments</h2>
          <p>Card and PayPal payments are processed securely by PayPal. We never see or store your card details.</p>
          <h2 id="cookies">Cookies and analytics</h2>
          <p>With your permission, we use Google Analytics to count visits and see which pages are useful, so we can improve the site. It sets cookies and shares anonymised usage data with Google. Nothing is collected if you choose Decline, and you can change your choice any time with “Cookie settings” at the bottom of every page.</p>
          <h2>Children’s privacy</h2>
          <p>We never publish children’s surnames, exact addresses or other identifying details. Photos are shared with care and with the consent of guardians.</p>
          <h2>Your choices</h2>
          <p>You can unsubscribe from updates at any time, or ask us to delete your details by emailing <a href={`mailto:${SITE.contact.email}`}>{SITE.contact.email}</a>.</p>
        </div>
      </section>
    </>
  )
}
