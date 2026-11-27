import { lazy, Suspense } from 'react'
import { BrowserRouter, HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import { Loading } from './components/ui.jsx'
import { SettingsProvider } from './lib/hooks.jsx'
import Home from './pages/Home.jsx'
import About from './pages/About.jsx'
import Leadership from './pages/Leadership.jsx'
import Programmes, { Campaigns } from './pages/Programmes.jsx'
import Campaign from './pages/Campaign.jsx'
import Sponsor from './pages/Sponsor.jsx'
import { Stories, Story, Gallery } from './pages/Stories.jsx'
import { GetInvolved, Contact, Privacy } from './pages/Involved.jsx'
import Donate, { ThankYou } from './pages/Donate.jsx'
import NotFound from './pages/NotFound.jsx'
import { stories } from './data/seed.js'

const Admin = lazy(() => import('./admin/Admin.jsx'))

// The static preview build uses hash URLs; the production build uses clean URLs.
const Router = import.meta.env.VITE_HASH_ROUTER === '1' ? HashRouter : BrowserRouter

// In the browser. At build time, src/entry-server.jsx wraps AppRoutes in a StaticRouter instead.
export default function App() {
  return (
    <SettingsProvider>
      <Router>
        <AppRoutes />
      </Router>
    </SettingsProvider>
  )
}

export function AppRoutes() {
  return (
        <Routes>
          <Route path="/admin/*" element={<Suspense fallback={<Loading />}><Admin /></Suspense>} />
          <Route path="/donate" element={<Donate />} />
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="about" element={<About />} />
            <Route path="leadership" element={<Leadership />} />
            <Route path="programmes" element={<Programmes />} />
            <Route path="campaigns" element={<Campaigns />} />
            <Route path="campaigns/:slug" element={<Campaign />} />
            <Route path="sponsor" element={<Sponsor />} />
            <Route path="stories" element={<Stories />} />
            <Route path="stories/:slug" element={<Story />} />
            <Route path="gallery" element={<Gallery />} />
            <Route path="get-involved" element={<GetInvolved />} />
            <Route path="contact" element={<Contact />} />
            <Route path="privacy" element={<Privacy />} />
            <Route path="donate/thank-you" element={<ThankYou />} />
            {/* Old WordPress URLs → new pages, so existing links and Google results keep working */}
            <Route path="our-dairy-farming-initiative" element={<Navigate to="/campaigns/dairy-herd" replace />} />
            <Route path="blog" element={<Navigate to="/stories" replace />} />
            <Route path="create-your-website-with-blocks" element={<Navigate to="/" replace />} />
            {stories.map((s) => <Route key={s.slug} path={s.slug} element={<Navigate to={`/stories/${s.slug}`} replace />} />)}
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
  )
}
