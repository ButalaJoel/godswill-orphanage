// Runs after `vite build` and `vite build --ssr`. Writes a real HTML file for every public page into dist/, with the
// page text, title, description, canonical address and share tags already inside, so search engines, AI crawlers and
// WhatsApp/Facebook link previews see the real page without running JavaScript. Adapted from the Peacock Paints prerender.
// The staff dashboard and the donate form are not prerendered (they get the right tags but start empty). No headless browser.
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const DIST = 'dist'
const template = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8')
const ssr = await import(pathToFileURL(path.resolve('.ssr/entry-server.js')).href)
const SITE_URL = String(ssr.SITE.url).replace(/\/$/, '')

// 1. Published content from the database (or the built-in content in demo mode).
const data = await ssr.loadData()
if (ssr.isDemo) console.warn('  ! No Supabase keys at build time: pages are prerendered with the built-in starter content.')
globalThis.__LOL_DATA__ = data
const dataTag = '<script>window.__LOL_DATA__=' + JSON.stringify(data).replace(/</g, '\\u003c') + '</script>'

// 2. Which pages to write.
const STATIC = ['/', '/about', '/leadership', '/programmes', '/campaigns', '/sponsor', '/stories', '/gallery', '/get-involved', '/contact', '/privacy']
const campaigns = (data.campaigns || []).map((c) => '/campaigns/' + c.slug)
const stories = (data.stories || []).map((s) => '/stories/' + s.slug)
const publicPaths = [...new Set([...STATIC, ...campaigns, ...stories])]
// Pages with the right tags but no prerendered content: the form depends on the link's ?amount=… and runs live.
const headOnly = { '/donate': { title: 'Donate', description: 'Give to The Legacy of Love Global Foundation in Kiboga, Uganda — once or monthly, with PayPal or card.' } }
const noindexShells = ['/admin', '/donate/thank-you']

// 3. Build the HTML.
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const DEFAULT_IMAGE = SITE_URL + '/images/og-image.jpg'
// Share images must be JPG/PNG for WhatsApp; /images/x.webp uses /images/og/x.jpg when one exists.
function shareImage(src) {
  if (!src) return DEFAULT_IMAGE
  const m = /^\/images\/([\w-]+)\.webp$/.exec(src)
  if (m) return fs.existsSync(path.join(DIST, 'images/og', m[1] + '.jpg')) ? SITE_URL + '/images/og/' + m[1] + '.jpg' : DEFAULT_IMAGE
  if (/^https?:\/\//.test(src) && /\.(jpe?g|png)(\?|$)/i.test(src)) return src
  return DEFAULT_IMAGE
}
function setTag(html, re, tag) {
  if (!re.test(html)) throw new Error('index.html is missing a tag the prerender expects: ' + re)
  return html.replace(re, tag)
}
function page({ path: p, title, description, image, body = '', noindex = false, withData = true }) {
  const url = SITE_URL + (p === '/' ? '/' : p)
  let html = template
  html = setTag(html, /<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
  html = setTag(html, /<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${esc(description)}" />`)
  html = setTag(html, /<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${esc(title)}" />`)
  html = setTag(html, /<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${esc(description)}" />`)
  html = setTag(html, /<meta property="og:image" content="[^"]*" \/>/, `<meta property="og:image" content="${esc(shareImage(image))}" />`)
  const extra = noindex
    ? '<meta name="robots" content="noindex" />'
    : `<link rel="canonical" href="${esc(url)}" />\n    <meta property="og:url" content="${esc(url)}" />`
  html = html.replace('</head>', '    ' + extra + (withData ? '\n    ' + dataTag : '') + '\n  </head>')
  if (!html.includes('<div id="root"></div>')) throw new Error('index.html is missing <div id="root"></div>')
  return html.replace('<div id="root"></div>', '<div id="root">' + body + '</div>')
}
function write(p, html) {
  const file = p === '/' ? path.join(DIST, 'index.html') : path.join(DIST, p.slice(1), 'index.html')
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, html)
}

// Rendered pages first, while dist/index.html is still the plain template.
const out = []
let failed = 0
for (const p of publicPaths) {
  try {
    const { html, head } = ssr.render(p)
    if (!head?.title) throw new Error('the page did not set a title')
    out.push([p, page({ path: p, ...head, body: html })])
  } catch (e) { failed++; console.error('  x ' + p + ': ' + e.message) }
}
if (failed) { console.error(failed + ' page(s) failed to prerender.'); process.exit(1) }

const base = 'The Legacy of Love Global Foundation'
for (const [p, m] of Object.entries(headOnly)) out.push([p, page({ path: p, title: `${m.title} | ${base}`, description: m.description, withData: false })])
const shell = page({ path: '/', title: base, description: 'The Legacy of Love Global Foundation', noindex: true, withData: false })
for (const p of noindexShells) out.push([p, shell])
for (const [p, html] of out) write(p, html)
// Everything else (dashboard sub-pages, unknown addresses) gets the empty, noindex app shell via vercel.json.
fs.writeFileSync(path.join(DIST, '200.html'), shell)

// 4. Sitemap from the pages that actually exist.
const today = new Date().toISOString().slice(0, 10)
const listed = [...publicPaths, ...Object.keys(headOnly)]
fs.writeFileSync(path.join(DIST, 'sitemap.xml'),
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  listed.map((p) => `  <url><loc>${SITE_URL}${p === '/' ? '/' : p}</loc><lastmod>${today}</lastmod></url>`).join('\n') + '\n</urlset>\n')

console.log(`Prerendered ${publicPaths.length} pages (${ssr.isDemo ? 'starter content' : 'live content'}), plus donate, shells and sitemap.xml.`)
