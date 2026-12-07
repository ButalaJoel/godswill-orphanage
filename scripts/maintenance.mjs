// Switches the whole site to the maintenance page, and back. Nothing is deleted: the code, database,
// domain and Search Console stay as they are.
//
//   npm run maintenance:on    then commit and push → every page shows public/maintenance.html
//   npm run maintenance:off   then commit and push → the normal site is back
//
// "on" saves the normal vercel.json as vercel.live.json and writes a config that answers every address with the
// maintenance page and status 503 ("temporarily unavailable"), which tells Google to keep the pages and come back
// later instead of dropping them. "off" puts vercel.live.json back.
import fs from 'node:fs'

const LIVE = 'vercel.json'
const BACKUP = 'vercel.live.json'
const mode = process.argv[2]

const maintenance = {
  routes: [
    // Every address except the page's own logo and icon gets the maintenance page with status 503.
    {
      src: '/((?!brand/|favicon\\.png).*)',
      dest: '/maintenance.html',
      status: 503,
      headers: { 'Retry-After': '86400', 'Cache-Control': 'no-store' },
    },
  ],
}

if (mode === 'on') {
  if (fs.existsSync(BACKUP)) {
    console.log('Maintenance mode is already on (vercel.live.json exists). Nothing changed.')
    process.exit(0)
  }
  fs.copyFileSync(LIVE, BACKUP)
  fs.writeFileSync(LIVE, JSON.stringify(maintenance, null, 2) + '\n')
  console.log('Maintenance mode ON. Now commit and push: every page will show the maintenance page.')
} else if (mode === 'off') {
  if (!fs.existsSync(BACKUP)) {
    console.log('Maintenance mode is already off (no vercel.live.json). Nothing changed.')
    process.exit(0)
  }
  fs.copyFileSync(BACKUP, LIVE)
  fs.rmSync(BACKUP)
  console.log('Maintenance mode OFF. Now commit and push: the normal site comes back.')
} else {
  console.log('Use: npm run maintenance:on  or  npm run maintenance:off')
  process.exit(1)
}
