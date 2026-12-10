import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Menu, X, Heart, Phone, Mail, MapPin, MessageCircle, ChevronDown, Facebook, Instagram, Youtube } from 'lucide-react'
import { SITE } from '../config/site.js'
import { useSettings } from '../lib/hooks.jsx'
import NewsletterForm from './NewsletterForm.jsx'
import CookieBanner from './CookieBanner.jsx'
import { GA_ID, clearConsent } from '../lib/analytics.js'

// Desktop menu: pages grouped so they fit on one line. The mobile menu lists every page.
const NAV_GROUPS = [
  { label: 'About', items: [
    { to: '/about', label: 'About us', note: 'Our story, mission and values' },
    { to: '/leadership', label: 'Leadership', note: 'The team that leads the foundation' },
    { to: '/gallery', label: 'Gallery', note: 'Photos from the home' },
  ] },
  { label: 'Our work', items: [
    { to: '/programmes', label: 'What we do', note: 'Nutrition, education, health and more' },
    { to: '/campaigns', label: 'Appeals', note: 'The dairy herd and our other current appeals' },
    { to: '/stories', label: 'Stories', note: 'News and stories from Kiboga' },
  ] },
  { to: '/sponsor', label: 'Sponsor a child' },
  { to: '/get-involved', label: 'Get involved' },
  { to: '/contact', label: 'Contact' },
]
const NAV = NAV_GROUPS.flatMap((g) => g.items || [g])

function NavGroup({ group, open, onToggle, onClose }) {
  const { pathname } = useLocation()
  const ref = useRef(null)
  const active = group.items.some((i) => pathname.startsWith(i.to))
  useEffect(() => {
    if (!open) return
    const onDoc = (e) => { if (!ref.current?.contains(e.target)) onClose() }
    const onKey = (e) => { if (e.key === 'Escape') { onClose(); ref.current?.querySelector('button')?.focus() } }
    document.addEventListener('pointerdown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('pointerdown', onDoc); document.removeEventListener('keydown', onKey) }
  }, [open, onClose])
  return (
    <div
      ref={ref}
      className={`nav__group ${open ? 'is-open' : ''}`}
      onMouseEnter={() => onToggle(true)}
      onMouseLeave={() => onClose()}
      onBlur={(e) => { if (!ref.current?.contains(e.relatedTarget)) onClose() }}
    >
      <button type="button" className={`nav__link nav__trigger ${active ? 'active' : ''}`} aria-expanded={open} onClick={() => onToggle()}>
        {group.label} <ChevronDown size={16} aria-hidden="true" />
      </button>
      <div className="nav__menu" hidden={!open}>
        {group.items.map((i) => (
          <NavLink key={i.to} to={i.to} className="nav__item" onClick={onClose}>
            <strong>{i.label}</strong>
            <span>{i.note}</span>
          </NavLink>
        ))}
      </div>
    </div>
  )
}

export function GiveButton({ size, children = 'Donate', to = '/donate', className = '', ...rest }) {
  return (
    <Link to={to} className={`btn btn--give ${size === 'lg' ? 'btn--lg' : ''} ${className}`} {...rest}>
      <Heart className="heart" size={size === 'lg' ? 22 : 18} fill="currentColor" aria-hidden="true" />
      {children}
    </Link>
  )
}

function Announcement() {
  const { settings } = useSettings()
  const [hidden, setHidden] = useState(false)
  // Read after the first render so the browser's first render matches the prerendered page.
  useEffect(() => {
    try { if (sessionStorage.getItem('gw-ann-hide') === '1') setHidden(true) } catch { /* storage unavailable */ }
  }, [])
  if (!settings?.announcement || hidden) return null
  return (
    <div className="announce">
      <div className="wrap announce__in">
        <Link to={settings.announcement_link || '/donate'}>{settings.announcement}</Link>
        <button
          className="announce__x"
          aria-label="Hide announcement"
          onClick={() => { setHidden(true); try { sessionStorage.setItem('gw-ann-hide', '1') } catch { /* ignore */ } }}
        >
          <X size={16} />
        </button>
      </div>
    </div>
  )
}

function Header() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [top, setTop] = useState(0)
  const [menu, setMenu] = useState(null)
  // The mobile drawer is placed on document.body, which only exists in the browser.
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const headerRef = useRef(null)
  const { pathname } = useLocation()
  useEffect(() => { setOpen(false); setMenu(null) }, [pathname])
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8)
    on(); window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    // The menu sits just below the header (which may be lower when the announcement bar shows).
    if (open && headerRef.current) setTop(Math.max(0, headerRef.current.getBoundingClientRect().bottom))
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    if (open) window.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', onKey) }
  }, [open])

  return (
    <header ref={headerRef} className={`site-header ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="wrap site-header__in">
        <Link to="/" className="brand" aria-label="The Legacy of Love Global Foundation — home">
          <img src="/images/mark.png" alt="" width="52" height="50" />
          <span className="brand__text">
            <strong>The Legacy of Love</strong>
            <small>Global Foundation</small>
          </span>
        </Link>
        <nav className="nav" aria-label="Main">
          {NAV_GROUPS.map((g) => g.items ? (
            <NavGroup
              key={g.label} group={g} open={menu === g.label}
              onToggle={(force) => setMenu((m) => (force === true ? g.label : m === g.label ? null : g.label))}
              onClose={() => setMenu((m) => (m === g.label ? null : m))}
            />
          ) : (
            <NavLink key={g.to} to={g.to} className="nav__link">{g.label}</NavLink>
          ))}
        </nav>
        <div className="header-actions">
          <GiveButton className="header-give">Donate</GiveButton>
          <button className="menu-btn" aria-expanded={open} aria-controls="drawer" onClick={() => setOpen((o) => !o)}>
            {open ? <X /> : <Menu />}
            <span className="sr-only">Menu</span>
          </button>
        </div>
      </div>
      {/* Rendered outside the header: the header's blur effect would otherwise squeeze the menu to the header's height. */}
      {mounted && createPortal(
        <div id="drawer" className={`drawer ${open ? 'is-open' : ''}`} hidden={!open} style={{ top }}>
          <nav aria-label="Mobile">
            {NAV.map((n) => <NavLink key={n.to} to={n.to} onClick={() => setOpen(false)}>{n.label}</NavLink>)}
          </nav>
          <GiveButton size="lg" className="btn--block" onClick={() => setOpen(false)}>Donate now</GiveButton>
          <a className="drawer__call" href={SITE.contact.phoneHref}><Phone size={18} /> {SITE.contact.phone}</a>
        </div>,
        document.body,
      )}
    </header>
  )
}

const SOCIAL_LINKS = [
  ['facebook', 'Facebook', Facebook],
  ['instagram', 'Instagram', Instagram],
  ['youtube', 'YouTube', Youtube],
].filter(([key]) => SITE.social[key])

function Footer() {
  const year = new Date().getFullYear()
  const { pathname } = useLocation()
  return (
    <footer className="site-footer">
      {!pathname.startsWith('/donate') && <div className="wrap footer-cta">
        <div>
          <h2>Stand with the children of Kiboga.</h2>
          <p>$38 a month keeps one child in school, fed and cared for.</p>
        </div>
        <div className="footer-cta__btns">
          <GiveButton size="lg" to="/donate?frequency=monthly&amount=38">Give monthly</GiveButton>
          <Link className="btn btn--light btn--lg" to="/donate">Give once</Link>
        </div>
      </div>}
      <div className="wrap footer-grid">
        <div className="footer-col footer-col--brand">
          <Link to="/" className="brand brand--light">
            <img src="/images/mark.png" alt="" width="52" height="50" />
            <span className="brand__text"><strong>The Legacy of Love</strong><small>Global Foundation</small></span>
          </Link>
          <p className="footer-slogan">{SITE.slogan}</p>
          <p>A not-for-profit humanitarian organisation inspired by Christian values, caring for vulnerable children and families in Uganda.</p>
        </div>
        <div className="footer-col">
          <h3>Explore</h3>
          <ul>
            <li><Link to="/about">About us</Link></li>
            <li><Link to="/leadership">Our leadership</Link></li>
            <li><Link to="/programmes">What we do</Link></li>
            <li><Link to="/campaigns">Appeals</Link></li>
            <li><Link to="/stories">Stories</Link></li>
            <li><Link to="/gallery">Gallery</Link></li>
          </ul>
        </div>
        <div className="footer-col">
          <h3>Help</h3>
          <ul>
            <li><Link to="/donate">Donate</Link></li>
            <li><Link to="/sponsor">Sponsor a child</Link></li>
            <li><Link to="/get-involved">Volunteer or partner</Link></li>
            <li><Link to="/contact">Contact us</Link></li>
          </ul>
        </div>
        <div className="footer-col">
          <h3>Get updates</h3>
          <p>News from the home, a few times a year.</p>
          <NewsletterForm compact />
          <ul className="footer-contact">
            <li><Phone size={16} /> <a href={SITE.contact.phoneHref}>{SITE.contact.phone}</a></li>
            <li><Mail size={16} /> <a className="foot__email" href={`mailto:${SITE.contact.email}`}>{SITE.contact.email.split('@')[0]}@<wbr />{SITE.contact.email.split('@')[1]}</a></li>
            <li><MapPin size={16} /> <span>{SITE.location}<br />{SITE.poBox}</span></li>
          </ul>
          {SOCIAL_LINKS.length > 0 && (
            <ul className="footer-social" aria-label="Follow us">
              {SOCIAL_LINKS.map(([key, label, Icon]) => (
                <li key={key}><a href={SITE.social[key]} target="_blank" rel="noreferrer" aria-label={`${SITE.name} on ${label}`}><Icon size={20} /></a></li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="wrap footer-base">
        <span>© {year} {SITE.name}</span>
        <span><Link to="/privacy">Privacy</Link>{GA_ID && <button type="button" className="foot__cookies" onClick={clearConsent}>Cookie settings</button>} <Link to="/admin">Staff login</Link></span>
      </div>
    </footer>
  )
}

function MobileGiveBar() {
  const { pathname } = useLocation()
  if (pathname.startsWith('/donate')) return null
  return (
    <div className="give-bar">
      <a className="give-bar__wa" href={`https://wa.me/${SITE.contact.whatsapp}`} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp">
        <MessageCircle size={22} />
      </a>
      <GiveButton className="btn--block">Donate now</GiveButton>
    </div>
  )
}

function ScrollTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

export default function Layout() {
  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <ScrollTop />
      <Announcement />
      <Header />
      <main id="main"><Outlet /></main>
      <Footer />
      <MobileGiveBar />
      <CookieBanner />
    </>
  )
}
