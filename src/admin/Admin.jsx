import { useEffect, useState } from 'react'
import { NavLink, Route, Routes, Link, useNavigate } from 'react-router-dom'
import { LayoutDashboard, HandCoins, Megaphone, Newspaper, Images, Baby, Inbox, Mail, Settings as Cog, LogOut, ExternalLink, Menu, X, UsersRound, Eye, EyeOff } from 'lucide-react'
import { getUser, signIn, signOut, sendPasswordReset, isDemo, listMessages } from '../lib/api.js'
import { useDocumentTitle } from '../lib/hooks.jsx'
import { ToastProvider } from './kit.jsx'
import Overview from './Overview.jsx'
import Donations from './Donations.jsx'
import { Campaigns, Stories, Gallery, Children, Team } from './Content.jsx'
import { Messages, Subscribers } from './Inbox.jsx'
import Settings from './Settings.jsx'
import '../styles/admin.css'

function Login({ onDone }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [err, setErr] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault(); setBusy(true); setErr('')
    try { const r = await signIn(email, password); onDone(r.user) } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  async function reset() {
    if (!email) return setErr('Enter your email first, then choose “Forgot password”.')
    try { await sendPasswordReset(email); setMsg('Check your inbox for a reset link.') } catch (x) { setErr(x.message) }
  }
  return (
    <div className="login">
      <form className="login__card" onSubmit={submit}>
        <img className="login__logo" src="/brand/legacy-of-love-logo.png" alt="The Legacy of Love Global Foundation" />
        <h1>Staff dashboard</h1>
        <p className="muted">The Legacy of Love Global Foundation</p>
        {isDemo && <div className="notice notice--warn">Demo mode: the database isn’t connected yet, so any email and password will open the dashboard and changes stay in this browser.</div>}
        {err && <div className="notice notice--err" role="alert">{err}</div>}
        {msg && <div className="notice notice--ok" role="status">{msg}</div>}
        <div className="field"><label htmlFor="l-email">Email</label><input id="l-email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div className="field">
          <label htmlFor="l-pw">Password</label>
          <div className="pw-field">
            <input id="l-pw" type={showPw ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" className="pw-field__eye" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? 'Hide password' : 'Show password'} aria-pressed={showPw}>
              {showPw ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            </button>
          </div>
        </div>
        <button className="btn btn--lg btn--block" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        {!isDemo && <button type="button" className="linkish" onClick={reset}>Forgot password</button>}
        <Link to="/" className="login__back">Back to the website</Link>
      </form>
    </div>
  )
}

const NAV = [
  { to: '', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: 'donations', label: 'Donations', icon: HandCoins },
  { to: 'campaigns', label: 'Appeals', icon: Megaphone },
  { to: 'stories', label: 'Stories', icon: Newspaper },
  { to: 'gallery', label: 'Gallery', icon: Images },
  { to: 'children', label: 'Sponsorship', icon: Baby },
  { to: 'team', label: 'Team', icon: UsersRound },
  { to: 'messages', label: 'Inbox', icon: Inbox, badge: true },
  { to: 'subscribers', label: 'Subscribers', icon: Mail },
  { to: 'settings', label: 'Settings', icon: Cog },
]

export default function Admin() {
  useDocumentTitle('Dashboard')
  const [user, setUser] = useState(undefined)
  const [unread, setUnread] = useState(0)
  const [menu, setMenu] = useState(false)
  const nav = useNavigate()
  useEffect(() => { getUser().then(setUser) }, [])
  useEffect(() => {
    if (!user) return
    const tick = () => listMessages().then((m) => setUnread(m.filter((x) => x.status === 'new').length)).catch(() => {})
    tick()
    const t = setInterval(tick, 60000)
    return () => clearInterval(t)
  }, [user])
  useEffect(() => { const m = document.querySelector('meta[name="robots"]') || Object.assign(document.createElement('meta'), { name: 'robots' }); m.content = 'noindex'; document.head.appendChild(m) }, [])

  if (user === undefined) return null
  if (!user) return <Login onDone={setUser} />

  return (
    <ToastProvider>
      <div className={`admin ${menu ? 'menu-open' : ''}`}>
        <aside className="aside">
          <div className="aside__brand">
            <img src="/images/mark.png" alt="" width="38" height="37" />
            <div><strong>The Legacy of Love</strong><small>Global Foundation</small></div>
            <button className="icon-btn aside__close" onClick={() => setMenu(false)} aria-label="Close menu"><X /></button>
          </div>
          <nav onClick={() => setMenu(false)}>
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className="aside__link">
                <n.icon size={19} aria-hidden="true" /> <span>{n.label}</span>
                {n.badge && unread > 0 && <span className="badge">{unread}</span>}
              </NavLink>
            ))}
          </nav>
          <div className="aside__foot">
            <a href="/" target="_blank" rel="noreferrer" className="aside__link"><ExternalLink size={19} /> <span>View website</span></a>
            <button className="aside__link" onClick={async () => { await signOut(); setUser(null); nav('/admin') }}><LogOut size={19} /> <span>Sign out</span></button>
            <p className="aside__user">{user.email}</p>
          </div>
        </aside>
        <div className="admin__main">
          <header className="topbar">
            <button className="icon-btn topbar__menu" onClick={() => setMenu(true)} aria-label="Open menu"><Menu /></button>
            {isDemo && <span className="demo-flag">Demo mode — changes are saved in this browser only</span>}
          </header>
          <div className="admin__content">
            <Routes>
              <Route index element={<Overview />} />
              <Route path="donations" element={<Donations />} />
              <Route path="campaigns" element={<Campaigns />} />
              <Route path="stories" element={<Stories />} />
              <Route path="gallery" element={<Gallery />} />
              <Route path="children" element={<Children />} />
              <Route path="team" element={<Team />} />
              <Route path="messages" element={<Messages onChange={(n) => setUnread(n)} />} />
              <Route path="subscribers" element={<Subscribers />} />
              <Route path="settings" element={<Settings />} />
            </Routes>
          </div>
        </div>
      </div>
    </ToastProvider>
  )
}
