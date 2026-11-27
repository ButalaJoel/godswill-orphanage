import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

const PAGES = ['', 'about', 'leadership', 'programmes', 'campaigns', 'campaigns/dairy-herd', 'campaigns/where-most-needed', 'sponsor', 'stories', 'gallery', 'get-involved', 'contact', 'donate', 'privacy',
  'stories/beyond-milk-how-dairy-farming-supports-education-and-growth',
  'stories/sustainable-farming-a-pathway-to-empowerment-for-orphans',
  'stories/the-journey-of-a-dairy-cow-from-donation-to-nourishment']

// Writes robots.txt and sitemap.xml for whatever domain VITE_SITE_URL points at.
function seoFiles(site) {
  return {
    name: 'seo-files',
    generateBundle() {
      const urls = PAGES.map((p) => `  <url><loc>${site}/${p}</loc></url>`).join('\n')
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n` })
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nDisallow: /admin\nSitemap: ${site}/sitemap.xml\n` })
    },
  }
}

export default defineConfig(({ mode, isSsrBuild }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const site = (env.VITE_SITE_URL || 'https://www.thelegacyofloveglobalfoundation.org').replace(/\/$/, '')
  process.env.VITE_SITE_URL = site // makes %VITE_SITE_URL% in index.html resolve
  return {
    plugins: [react(), ...(isSsrBuild ? [] : [seoFiles(site)])],
    // The build-time renderer (src/entry-server.jsx) is a single file for Node, so it skips the browser chunking.
    build: isSsrBuild ? {} : {
      rollupOptions: {
        output: {
          manualChunks: {
            react: ['react', 'react-dom', 'react-router-dom'],
            motion: ['framer-motion'],
            supabase: ['@supabase/supabase-js'],
          },
        },
      },
    },
  }
})
