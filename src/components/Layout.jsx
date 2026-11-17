import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Menu, X, Heart, Phone, Mail, MapPin, MessageCircle } from 'lucide-react'
import { SITE } from '../config/site.js'
import { useSettings } from '../lib/hooks.jsx'
import NewsletterForm from './NewsletterForm.jsx'

const NAV = [
  { to: '/about', label: 'About us' },
  { to: '/leadership', label: 'Leadership' },
  { to: '/programmes', label: 'What we do' },
  { to: '/campaigns/dairy-herd', label: 'Dairy appeal' },
  { to: '/sponsor', label: 'Sponsor a child' },
  { to: '/stories', label: 'Stories' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/get-involved', label: 'Get involved' },
]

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
  const [hidden, setHidden] = useState(() => {
    try { return sessionStorage.getItem('gw-ann-hide') === '1' } catch { return false }
  })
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
  const headerRef = useRef(null)
  const { pathname } = useLocation()
  useEffect(() => setOpen(false), [pathname])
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
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} className="nav__link">{n.label}</NavLink>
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
      {createPortal(
        <div id="drawer" className={`drawer ${open ? 'is-open' : ''}`} hidden={!open} style={{ top }}>
          <nav aria-label="Mobile">
            {NAV.map((n) => <NavLink key={n.to} to={n.to} onClick={() => setOpen(false)}>{n.label}</NavLink>)}
            <NavLink to="/contact" onClick={() => setOpen(false)}>Contact</NavLink>
          </nav>
          <GiveButton size="lg" className="btn--block" onClick={() => setOpen(false)}>Donate now</GiveButton>
          <a className="drawer__call" href={SITE.contact.phoneHref}><Phone size={18} /> {SITE.contact.phone}</a>
        </div>,
        document.body,
      )}
    </header>
  )
}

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
          <p>Caring for orphans and vulnerable children in {SITE.location}, since {SITE.founded}.</p>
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
            <li><Mail size={16} /> <a href={`mailto:${SITE.contact.email}`}>Email us</a></li>
            <li><MapPin size={16} /> {SITE.location}</li>
          </ul>
        </div>
      </div>
      <div className="wrap footer-base">
        <span>© {year} {SITE.name}</span>
        <span><Link to="/privacy">Privacy</Link> <Link to="/admin">Staff login</Link></span>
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
    </>
  )
}
