// Data layer. Uses Supabase when VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY are set;
// otherwise runs in "demo mode" with seed content, saving changes in this browser only.
import { createClient } from '@supabase/supabase-js'
import * as seed from '../data/seed.js'
import { usdValue } from '../config/site.js'

const URL_ = import.meta.env.VITE_SUPABASE_URL
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY
export const supabase = URL_ && KEY ? createClient(URL_, KEY) : null
export const isDemo = !supabase

/* ------------------------------------------------------------------ demo store */
const DB_KEY = 'gw-demo-db-v1'
let memory = null
function load() {
  if (memory) return memory
  try {
    const raw = localStorage.getItem(DB_KEY)
    if (raw) {
      memory = JSON.parse(raw)
      memory.team ??= structuredClone(seed.team) // demo data saved before the Team section existed
      return memory
    }
  } catch { /* storage unavailable */ }
  memory = {
    settings: { ...seed.settings },
    campaigns: structuredClone(seed.campaigns),
    stories: structuredClone(seed.stories),
    gallery: structuredClone(seed.gallery),
    children: structuredClone(seed.children),
    team: structuredClone(seed.team),
    donations: [],
    messages: [],
    subscribers: [],
  }
  return memory
}
function save() {
  try { localStorage.setItem(DB_KEY, JSON.stringify(memory)) } catch { /* quota or private mode */ }
}
export function resetDemo() {
  try { localStorage.removeItem(DB_KEY) } catch { /* ignore */ }
  memory = null
}
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()))
const now = () => new Date().toISOString()
const delay = (v) => new Promise((r) => setTimeout(() => r(v), 120))

function upsertLocal(table, item) {
  const db = load()
  const list = db[table]
  if (item.id) {
    const i = list.findIndex((x) => x.id === item.id)
    if (i >= 0) list[i] = { ...list[i], ...item, updated_at: now() }
    else list.unshift({ ...item, created_at: now() })
  } else list.unshift({ ...item, id: uid(), created_at: now() })
  save()
  return delay(item.id ? list.find((x) => x.id === item.id) : list[0])
}
function removeLocal(table, id) {
  const db = load()
  db[table] = db[table].filter((x) => x.id !== id)
  save()
  return delay(true)
}
const unwrap = ({ data, error }) => {
  if (error) throw new Error(error.message)
  return data
}

/* ------------------------------------------------------------------ settings */
export async function getSettings() {
  if (isDemo) return delay(load().settings)
  const data = unwrap(await supabase.from('settings').select('*').eq('id', 1).maybeSingle())
  return { ...seed.settings, ...(data || {}) }
}
export async function updateSettings(patch) {
  if (isDemo) {
    const db = load(); db.settings = { ...db.settings, ...patch }; save(); return delay(db.settings)
  }
  return unwrap(await supabase.from('settings').upsert({ id: 1, ...patch }).select().single())
}

/* ------------------------------------------------------------------ campaigns */
function withProgress(c, donations, rate) {
  const fromGifts = donations
    .filter((d) => d.campaign_id === c.id && d.status === 'completed')
    .reduce((s, d) => s + usdValue(d, rate), 0)
  return { ...c, raised: Number(c.raised_amount || 0) + fromGifts }
}
export async function listCampaigns({ all = false } = {}) {
  if (isDemo) {
    const db = load()
    return delay(db.campaigns.filter((c) => all || c.active).map((c) => withProgress(c, db.donations, db.settings.usd_to_ugx)))
  }
  let q = supabase.from('campaigns_with_progress').select('*').order('featured', { ascending: false }).order('created_at')
  if (!all) q = q.eq('active', true)
  return unwrap(await q)
}
export async function getCampaign(slug) {
  const list = await listCampaigns({ all: true })
  return list.find((c) => c.slug === slug) || null
}
export async function saveCampaign(c) {
  const { raised, ...row } = c
  if (isDemo) return upsertLocal('campaigns', row)
  return unwrap(await supabase.from('campaigns').upsert(row).select().single())
}
export async function deleteCampaign(id) {
  if (isDemo) return removeLocal('campaigns', id)
  return unwrap(await supabase.from('campaigns').delete().eq('id', id))
}

/* ------------------------------------------------------------------ stories */
export async function listStories({ all = false } = {}) {
  if (isDemo) {
    const s = load().stories.filter((x) => all || x.published)
    return delay([...s].sort((a, b) => (b.published_at || '').localeCompare(a.published_at || '')))
  }
  let q = supabase.from('stories').select('*').order('published_at', { ascending: false })
  if (!all) q = q.eq('published', true)
  return unwrap(await q)
}
export async function getStory(slug) {
  if (isDemo) return delay(load().stories.find((s) => s.slug === slug) || null)
  return unwrap(await supabase.from('stories').select('*').eq('slug', slug).maybeSingle())
}
export async function saveStory(s) {
  if (isDemo) return upsertLocal('stories', s)
  return unwrap(await supabase.from('stories').upsert(s).select().single())
}
export async function deleteStory(id) {
  if (isDemo) return removeLocal('stories', id)
  return unwrap(await supabase.from('stories').delete().eq('id', id))
}

/* ------------------------------------------------------------------ gallery */
export async function listGallery() {
  if (isDemo) return delay(load().gallery)
  return unwrap(await supabase.from('gallery').select('*').order('sort', { ascending: true }).order('created_at', { ascending: false }))
}
export async function saveGalleryItem(item) {
  if (isDemo) return upsertLocal('gallery', item)
  return unwrap(await supabase.from('gallery').upsert(item).select().single())
}
export async function deleteGalleryItem(id) {
  if (isDemo) return removeLocal('gallery', id)
  return unwrap(await supabase.from('gallery').delete().eq('id', id))
}

/* ------------------------------------------------------------------ children (sponsorship) */
export async function listChildren({ all = false } = {}) {
  if (isDemo) return delay(load().children.filter((c) => all || c.visible !== false))
  // Public visitors read a view without the private sponsor columns.
  const q = all
    ? supabase.from('children').select('*').order('created_at', { ascending: false })
    : supabase.from('public_children').select('*').order('created_at', { ascending: false })
  return unwrap(await q)
}
export async function saveChild(c) {
  if (isDemo) return upsertLocal('children', c)
  return unwrap(await supabase.from('children').upsert(c).select().single())
}
export async function deleteChild(id) {
  if (isDemo) return removeLocal('children', id)
  return unwrap(await supabase.from('children').delete().eq('id', id))
}

/* ------------------------------------------------------------------ team (leadership) */
const bySort = (a, b) => (a.sort ?? 99) - (b.sort ?? 99)
export async function listTeam({ all = false } = {}) {
  if (isDemo) return delay(load().team.filter((t) => all || t.visible !== false).sort(bySort))
  let q = supabase.from('team').select('*').order('sort', { ascending: true })
  if (!all) q = q.eq('visible', true)
  const { data, error } = await q
  // Before the team table is created, show the built-in list instead of an error.
  if (error) { if (all) throw new Error(error.message); return [...seed.team].sort(bySort) }
  return data
}
export async function saveTeamMember(t) {
  const row = { ...t, sort: Number(t.sort) || 0 }
  if (isDemo) return upsertLocal('team', row)
  if (String(row.id || '').startsWith('t-')) delete row.id
  return unwrap(await supabase.from('team').upsert(row).select().single())
}
export async function deleteTeamMember(id) {
  if (isDemo) return removeLocal('team', id)
  return unwrap(await supabase.from('team').delete().eq('id', id))
}

/* ------------------------------------------------------------------ donations */
// Public: records a donation intent (pending) or a verified PayPal capture.
export async function recordDonation(d) {
  const row = { status: 'pending', currency: 'USD', ...d }
  if (isDemo) return upsertLocal('donations', row)
  // Public inserts are restricted by RLS to status 'pending'; verified captures come from the edge function.
  const { error } = await supabase.from('donations').insert(row)
  if (error) throw new Error(error.message)
  return row
}
/* Server functions in /api (Vercel). In local dev or before they're configured they answer with
   HTML or 501, and the donate page falls back to what it can do without them. */
async function callApi(path, payload) {
  const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
  const isJson = (r.headers.get('content-type') || '').includes('application/json')
  const j = isJson ? await r.json() : {}
  if (!r.ok || !isJson) throw new Error(j.error || 'The payment service is not available right now. Try again or choose another way to give.')
  return j
}
export const paypalApi = (action, payload) => callApi('/api/paypal', { action, ...payload })
export const momoApi = (action, payload) => callApi('/api/momo', { action, ...payload })
let healthCache
export async function getPaymentHealth() {
  if (healthCache) return healthCache
  try {
    const r = await fetch('/api/health', { headers: { Accept: 'application/json' } })
    healthCache = (r.headers.get('content-type') || '').includes('application/json') ? await r.json() : {}
  } catch { healthCache = {} }
  return healthCache
}

export async function listDonations() {
  if (isDemo) return delay(load().donations)
  return unwrap(await supabase.from('donations').select('*').order('created_at', { ascending: false }))
}
export async function saveDonation(d) {
  if (isDemo) return upsertLocal('donations', d)
  return unwrap(await supabase.from('donations').upsert(d).select().single())
}
export async function deleteDonation(id) {
  if (isDemo) return removeLocal('donations', id)
  return unwrap(await supabase.from('donations').delete().eq('id', id))
}

/* ------------------------------------------------------------------ messages (contact, volunteer, partner, sponsorship) */
export async function submitMessage(kind, payload) {
  const { name, email, phone, message, ...meta } = payload
  const row = { kind, name, email, phone, message, meta, status: 'new' }
  if (isDemo) return upsertLocal('messages', row)
  const { error } = await supabase.from('messages').insert(row)
  if (error) throw new Error(error.message)
  return row
}
export async function listMessages() {
  if (isDemo) return delay(load().messages)
  return unwrap(await supabase.from('messages').select('*').order('created_at', { ascending: false }))
}
export async function updateMessage(id, patch) {
  if (isDemo) return upsertLocal('messages', { id, ...patch })
  return unwrap(await supabase.from('messages').update(patch).eq('id', id))
}
export async function deleteMessage(id) {
  if (isDemo) return removeLocal('messages', id)
  return unwrap(await supabase.from('messages').delete().eq('id', id))
}

/* ------------------------------------------------------------------ newsletter */
export async function subscribe(email, name = '') {
  const clean = String(email).trim().toLowerCase()
  if (isDemo) {
    const db = load()
    if (!db.subscribers.some((s) => s.email === clean)) upsertLocal('subscribers', { email: clean, name })
    return delay(true)
  }
  const { error } = await supabase.from('subscribers').insert({ email: clean, name })
  if (error && !/duplicate/i.test(error.message)) throw new Error(error.message)
  return true
}
export async function listSubscribers() {
  if (isDemo) return delay(load().subscribers)
  return unwrap(await supabase.from('subscribers').select('*').order('created_at', { ascending: false }))
}
export async function deleteSubscriber(id) {
  if (isDemo) return removeLocal('subscribers', id)
  return unwrap(await supabase.from('subscribers').delete().eq('id', id))
}

/* ------------------------------------------------------------------ uploads */
export async function uploadFile(file, folder = 'uploads') {
  if (isDemo) {
    if (file.size > 1.5e6) throw new Error('In demo mode images must be under 1.5 MB. Connect Supabase for full uploads.')
    return new Promise((res, rej) => {
      const r = new FileReader()
      r.onload = () => res(r.result)
      r.onerror = () => rej(new Error('Could not read that file.'))
      r.readAsDataURL(file)
    })
  }
  const ext = file.name.split('.').pop()
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const { error } = await supabase.storage.from('media').upload(path, file, { cacheControl: '31536000', upsert: false })
  if (error) throw new Error(error.message)
  return supabase.storage.from('media').getPublicUrl(path).data.publicUrl
}

/* ------------------------------------------------------------------ auth */
const DEMO_SESSION = 'gw-demo-session'
export async function signIn(email, password) {
  if (isDemo) {
    if (!email || !password) throw new Error('Enter an email and password.')
    try { sessionStorage.setItem(DEMO_SESSION, email) } catch { /* ignore */ }
    return { user: { email } }
  }
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw new Error(error.message)
  return data
}
export async function signOut() {
  if (isDemo) { try { sessionStorage.removeItem(DEMO_SESSION) } catch { /* ignore */ } return }
  await supabase.auth.signOut()
}
export async function getUser() {
  if (isDemo) {
    try { const e = sessionStorage.getItem(DEMO_SESSION); return e ? { email: e } : null } catch { return null }
  }
  const { data } = await supabase.auth.getUser()
  return data.user
}
export async function sendPasswordReset(email) {
  if (isDemo) return true
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + '/admin' })
  if (error) throw new Error(error.message)
  return true
}
