// Build-time only: renders a page to HTML. Used by scripts/prerender.mjs, never shipped to visitors.
// Same idea as the Peacock Paints prerender, adapted for react-router.
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom/server'
import { AppRoutes } from './App.jsx'
import { SettingsProvider } from './lib/hooks.jsx'
import { getSettings, listCampaigns, listStories, listGallery, listChildren, listTeam, isDemo } from './lib/api.js'
import { SITE } from './config/site.js'

export { SITE, isDemo }

// Published content only (the public key cannot read anything else). Keys match preloaded('…') in the pages.
export async function loadData() {
  const get = async (key, fn) => {
    try { return [key, await fn()] } catch (e) { console.warn(`  ! could not load ${key} at build time (${e.message}); that part fills in in the browser`); return [key, undefined] }
  }
  const pairs = await Promise.all([
    get('settings', getSettings),
    get('campaigns', () => listCampaigns()),
    get('campaignsAll', () => listCampaigns({ all: true })),
    get('stories', () => listStories()),
    get('gallery', listGallery),
    get('children', () => listChildren()),
    get('team', () => listTeam()),
  ])
  return Object.fromEntries(pairs.filter(([, v]) => v !== undefined))
}

// Returns the page's HTML and the title/description/image the page set with useDocumentTitle.
export function render(url) {
  globalThis.__LOL_HEAD__ = {}
  const html = renderToString(
    <SettingsProvider>
      <StaticRouter location={url}>
        <AppRoutes />
      </StaticRouter>
    </SettingsProvider>,
  )
  const head = globalThis.__LOL_HEAD__
  globalThis.__LOL_HEAD__ = null
  return { html, head }
}
