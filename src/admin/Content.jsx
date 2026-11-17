import { useState } from 'react'
import { Plus, Pencil, ExternalLink, Trash2 } from 'lucide-react'
import {
  listCampaigns, saveCampaign, deleteCampaign, listStories, saveStory, deleteStory,
  listGallery, saveGalleryItem, deleteGalleryItem, listChildren, saveChild, deleteChild,
  listTeam, saveTeamMember, deleteTeamMember,
} from '../lib/api.js'
import { useAsync } from '../lib/hooks.jsx'
import { money } from '../config/site.js'
import { Drawer, Confirm, Empty, ImageField, MultiImageField, FileField, slugify, fmtDate, useToast } from './kit.jsx'

const T = (label, value, onChange, props = {}) => (
  <div className="field"><label>{label}</label><input value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...props} /></div>
)
const TA = (label, value, onChange, props = {}) => (
  <div className="field"><label>{label}</label><textarea value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...props} /></div>
)
const Toggle = (label, checked, onChange) => (
  <label className="check"><input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} /> <span>{label}</span></label>
)

/* ================================================================ appeals */
export function Campaigns() {
  const { data, reload } = useAsync(() => listCampaigns({ all: true }), [])
  const [edit, setEdit] = useState(null)
  const toast = useToast()
  const set = (k) => (v) => setEdit((e) => ({ ...e, [k]: v }))
  async function save(e) {
    e.preventDefault()
    try {
      await saveCampaign({
        ...edit, slug: edit.slug || slugify(edit.title),
        goal_amount: edit.goal_amount ? Number(edit.goal_amount) : null,
        raised_amount: Number(edit.raised_amount || 0),
        unit_price: edit.unit_price ? Number(edit.unit_price) : null,
      })
      toast('Appeal saved'); setEdit(null); reload()
    } catch (x) { toast(x.message, 'err') }
  }
  return (
    <div>
      <div className="a-head">
        <h1 className="a-title">Appeals</h1>
        <button className="btn btn--sm" onClick={() => setEdit({ title: '', summary: '', body: '', active: true, featured: false, faqs: [], raised_amount: 0 })}><Plus size={16} /> New appeal</button>
      </div>
      <p className="muted">Each appeal gets its own page with a progress bar. Gifts made to an appeal on the website count towards it automatically.</p>
      <div className="cards">
        {(data || []).map((c) => {
          const pct = c.goal_amount ? Math.min(100, Math.round((c.raised / c.goal_amount) * 100)) : null
          return (
            <article key={c.id} className="acard">
              {c.image && <img src={c.image} alt="" />}
              <div className="acard__body">
                <h3>{c.title} {!c.active && <span className="pill">hidden</span>} {c.featured && <span className="pill pill--completed">featured</span>}</h3>
                <p className="muted">{money(c.raised)} raised{c.goal_amount ? ` of ${money(c.goal_amount)}` : ''}</p>
                {pct != null && <div className="mini-bar"><div style={{ width: `${pct}%` }} /></div>}
                <div className="acard__actions">
                  <button className="btn btn--sm btn--ghost" onClick={() => setEdit(c)}><Pencil size={15} /> Edit</button>
                  <a className="icon-btn" href={`/campaigns/${c.slug}`} target="_blank" rel="noreferrer" aria-label="View on website"><ExternalLink size={18} /></a>
                  <Confirm text={`Delete “${c.title}”? Gifts already recorded stay in Donations.`} onYes={async () => { await deleteCampaign(c.id); toast('Appeal deleted'); reload() }} />
                </div>
              </div>
            </article>
          )
        })}
      </div>
      <Drawer title={edit?.id ? 'Edit appeal' : 'New appeal'} open={!!edit} onClose={() => setEdit(null)} footer={<><button className="btn btn--ghost" onClick={() => setEdit(null)}>Cancel</button><button className="btn" form="camp-form">Save appeal</button></>}>
        {edit && (
          <form id="camp-form" onSubmit={save}>
            {T('Title', edit.title, set('title'), { required: true })}
            {T('Web address', edit.slug, set('slug'), { placeholder: slugify(edit.title) || 'auto from title' })}
            {TA('Short summary', edit.summary, set('summary'), { rows: 3, required: true })}
            {TA('Full story', edit.body, set('body'), { rows: 10 })}
            <small className="muted">Tip: start a line with “## ” to make a heading. Leave a blank line between paragraphs.</small>
            <div className="form-row">
              {T('Goal (USD)', edit.goal_amount, set('goal_amount'), { type: 'number', min: 0, placeholder: 'No goal' })}
              {T('Raised offline (USD)', edit.raised_amount, set('raised_amount'), { type: 'number', min: 0 })}
            </div>
            <div className="form-row">
              {T('Unit name (optional)', edit.unit_label, set('unit_label'), { placeholder: 'e.g. cow' })}
              {T('Unit price (USD)', edit.unit_price, set('unit_price'), { type: 'number', min: 0 })}
            </div>
            <ImageField label="Main photo" value={edit.image} onChange={set('image')} folder="campaigns" />
            {Toggle('Show on website', edit.active, set('active'))}
            {Toggle('Feature on the homepage', edit.featured, set('featured'))}
            <FaqEditor value={edit.faqs || []} onChange={set('faqs')} />
          </form>
        )}
      </Drawer>
    </div>
  )
}

function FaqEditor({ value, onChange }) {
  return (
    <fieldset className="faq-edit">
      <legend>Questions and answers</legend>
      {value.map((f, i) => (
        <div key={i} className="faq-edit__row">
          <input placeholder="Question" value={f.q} onChange={(e) => onChange(value.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)))} />
          <textarea placeholder="Answer" rows={2} value={f.a} onChange={(e) => onChange(value.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)))} />
          <button type="button" className="icon-btn icon-btn--danger" aria-label="Remove question" onClick={() => onChange(value.filter((_, j) => j !== i))}><Trash2 size={16} /></button>
        </div>
      ))}
      <button type="button" className="btn btn--sm btn--ghost" onClick={() => onChange([...value, { q: '', a: '' }])}><Plus size={15} /> Add question</button>
    </fieldset>
  )
}

/* ================================================================ stories */
const CATS = ['News', 'Dairy', 'Education', 'Health', 'Events', 'Newsletter']
export function Stories() {
  const { data, reload } = useAsync(() => listStories({ all: true }), [])
  const [edit, setEdit] = useState(null)
  const toast = useToast()
  const set = (k) => (v) => setEdit((e) => ({ ...e, [k]: v }))
  async function save(e) {
    e.preventDefault()
    try {
      await saveStory({ ...edit, slug: edit.slug || slugify(edit.title) })
      toast(edit.published ? 'Story published' : 'Draft saved'); setEdit(null); reload()
    } catch (x) { toast(x.message, 'err') }
  }
  return (
    <div>
      <div className="a-head">
        <h1 className="a-title">Stories and news</h1>
        <button className="btn btn--sm" onClick={() => setEdit({ title: '', excerpt: '', body: '', category: 'News', published: false, published_at: new Date().toISOString().slice(0, 10), gallery: [] })}><Plus size={16} /> New story</button>
      </div>
      <p className="muted">Share updates, newsletters and milestones. You can attach a finished PDF (like a printed newsletter) and a photo gallery.</p>
      {data?.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Story</th><th>Category</th><th>Date</th><th>Status</th><th /></tr></thead>
            <tbody>
              {data.map((s) => (
                <tr key={s.id} className="clickable" onClick={() => setEdit({ ...s, gallery: s.gallery || [] })}>
                  <td data-label="Story"><div className="cell-media">{s.cover && <img src={s.cover} alt="" />}<strong>{s.title}</strong></div></td>
                  <td data-label="Category">{s.category}</td>
                  <td data-label="Date">{fmtDate(s.published_at)}</td>
                  <td data-label="Status"><span className={`pill ${s.published ? 'pill--completed' : ''}`}>{s.published ? 'published' : 'draft'}</span></td>
                  <td onClick={(e) => e.stopPropagation()}><Confirm text={`Delete “${s.title}”?`} onYes={async () => { await deleteStory(s.id); toast('Story deleted'); reload() }} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <Empty title="No stories yet">Write your first update for supporters.</Empty>}
      <Drawer title={edit?.id ? 'Edit story' : 'New story'} open={!!edit} onClose={() => setEdit(null)} footer={<><button className="btn btn--ghost" onClick={() => setEdit(null)}>Cancel</button><button className="btn" form="story-form">{edit?.published ? 'Publish' : 'Save draft'}</button></>}>
        {edit && (
          <form id="story-form" onSubmit={save}>
            {T('Title', edit.title, set('title'), { required: true })}
            {TA('Short summary', edit.excerpt, set('excerpt'), { rows: 2 })}
            <div className="form-row">
              <div className="field"><label>Category</label><select value={edit.category} onChange={(e) => set('category')(e.target.value)}>{[...new Set([...CATS, edit.category])].map((c) => <option key={c}>{c}</option>)}</select></div>
              {T('Date', edit.published_at?.slice(0, 10), set('published_at'), { type: 'date' })}
            </div>
            <ImageField label="Cover photo" value={edit.cover} onChange={set('cover')} folder="stories" />
            {TA('Story', edit.body, set('body'), { rows: 14 })}
            <small className="muted">Start a line with “## ” for a heading, “- ” for a bullet. Wrap words in **double stars** for bold.</small>
            <MultiImageField label="Photo gallery" value={edit.gallery} onChange={set('gallery')} folder="stories" />
            <FileField label="Attach a PDF (optional)" value={edit.pdf_url} onChange={set('pdf_url')} />
            {Toggle('Published on the website', edit.published, set('published'))}
          </form>
        )}
      </Drawer>
    </div>
  )
}

/* ================================================================ gallery */
const GCATS = ['Children', 'Education', 'Nutrition', 'Health', 'Dairy', 'Community', 'Water', 'Building', 'Events']
export function Gallery() {
  const { data, reload } = useAsync(listGallery, [])
  const [edit, setEdit] = useState(null)
  const [adding, setAdding] = useState(null)
  const toast = useToast()
  async function addAll() {
    try {
      for (const url of adding.urls) await saveGalleryItem({ url, thumb: url, caption: '', category: adding.category })
      toast(`${adding.urls.length} photo${adding.urls.length > 1 ? 's' : ''} added`); setAdding(null); reload()
    } catch (x) { toast(x.message, 'err') }
  }
  return (
    <div>
      <div className="a-head">
        <h1 className="a-title">Gallery</h1>
        <button className="btn btn--sm" onClick={() => setAdding({ urls: [], category: 'Children' })}><Plus size={16} /> Add photos</button>
      </div>
      <p className="muted">Click a photo to edit its caption or category. Photos are resized automatically before upload.</p>
      <div className="g-grid">
        {(data || []).map((g) => (
          <button key={g.id} className="g-item" onClick={() => setEdit(g)}>
            <img src={g.thumb || g.url} alt={g.caption} loading="lazy" />
            <span>{g.caption || <em>No caption</em>}<small>{g.category}</small></span>
          </button>
        ))}
      </div>
      <Drawer title="Add photos" open={!!adding} onClose={() => setAdding(null)} footer={<><button className="btn btn--ghost" onClick={() => setAdding(null)}>Cancel</button><button className="btn" disabled={!adding?.urls.length} onClick={addAll}>Add to gallery</button></>}>
        {adding && (
          <>
            <div className="field"><label>Category</label><select value={adding.category} onChange={(e) => setAdding({ ...adding, category: e.target.value })}>{GCATS.map((c) => <option key={c}>{c}</option>)}</select></div>
            <MultiImageField label="Photos" value={adding.urls} onChange={(urls) => setAdding({ ...adding, urls })} folder="gallery" />
          </>
        )}
      </Drawer>
      <Drawer title="Edit photo" open={!!edit} onClose={() => setEdit(null)} footer={<>
        <button className="btn btn--ghost" style={{ marginRight: 'auto', color: 'var(--danger)' }} onClick={async () => { if (window.confirm('Remove this photo from the gallery?')) { await deleteGalleryItem(edit.id); toast('Photo removed'); setEdit(null); reload() } }}>Delete</button>
        <button className="btn" onClick={async () => { await saveGalleryItem(edit); toast('Photo updated'); setEdit(null); reload() }}>Save</button>
      </>}>
        {edit && (
          <>
            <img src={edit.url} alt="" className="g-preview" />
            {T('Caption', edit.caption, (v) => setEdit({ ...edit, caption: v }))}
            <div className="field"><label>Category</label><select value={edit.category} onChange={(e) => setEdit({ ...edit, category: e.target.value })}>{[...new Set([...GCATS, edit.category])].map((c) => <option key={c}>{c}</option>)}</select></div>
          </>
        )}
      </Drawer>
    </div>
  )
}

/* ================================================================ sponsorship children */
export function Children() {
  const { data, reload } = useAsync(() => listChildren({ all: true }), [])
  const [edit, setEdit] = useState(null)
  const toast = useToast()
  const set = (k) => (v) => setEdit((e) => ({ ...e, [k]: v }))
  async function save(e) {
    e.preventDefault()
    try { await saveChild({ ...edit, age: edit.age ? Number(edit.age) : null }); toast('Profile saved'); setEdit(null); reload() } catch (x) { toast(x.message, 'err') }
  }
  return (
    <div>
      <div className="a-head">
        <h1 className="a-title">Sponsorship</h1>
        <button className="btn btn--sm" onClick={() => setEdit({ first_name: '', age: '', bio: '', status: 'waiting', visible: true })}><Plus size={16} /> Add a child</button>
      </div>
      <div className="notice notice--warn">Safeguarding: use first names only. Never add surnames, school names, villages or anything that could identify where a child lives. Only add photos with a guardian’s consent.</div>
      {data?.length ? (
        <div className="cards cards--kids">
          {data.map((k) => (
            <article key={k.id} className="acard">
              {k.photo && <img src={k.photo} alt="" />}
              <div className="acard__body">
                <h3>{k.first_name}{k.age ? `, ${k.age}` : ''}</h3>
                <p><span className={`pill ${k.status === 'sponsored' ? 'pill--completed' : 'pill--pending'}`}>{k.status}</span> {!k.visible && <span className="pill">hidden</span>}</p>
                {k.sponsor_name && <p className="muted">Sponsor: {k.sponsor_name}</p>}
                <div className="acard__actions">
                  <button className="btn btn--sm btn--ghost" onClick={() => setEdit(k)}><Pencil size={15} /> Edit</button>
                  <Confirm text={`Remove ${k.first_name}’s profile?`} onYes={async () => { await deleteChild(k.id); toast('Profile removed'); reload() }} />
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : <Empty title="No children listed for sponsorship">Until you add profiles, the website invites sponsors to be matched with a child by your team.</Empty>}
      <Drawer title={edit?.id ? 'Edit profile' : 'Add a child'} open={!!edit} onClose={() => setEdit(null)} footer={<><button className="btn btn--ghost" onClick={() => setEdit(null)}>Cancel</button><button className="btn" form="kid-form">Save</button></>}>
        {edit && (
          <form id="kid-form" onSubmit={save}>
            <div className="form-row">
              {T('First name only', edit.first_name, set('first_name'), { required: true })}
              {T('Age', edit.age, set('age'), { type: 'number', min: 0, max: 21 })}
            </div>
            <ImageField label="Photo" value={edit.photo} onChange={set('photo')} folder="children" hint="Square photos work best." />
            {TA('About them', edit.bio, set('bio'), { rows: 4, placeholder: 'e.g. Loves football and wants to be a nurse.' })}
            <div className="form-row">
              <div className="field"><label>Status</label><select value={edit.status} onChange={(e) => set('status')(e.target.value)}><option value="waiting">waiting</option><option value="sponsored">sponsored</option></select></div>
              {T('Sponsor name (private)', edit.sponsor_name, set('sponsor_name'))}
            </div>
            {T('Sponsor email (private)', edit.sponsor_email, set('sponsor_email'), { type: 'email' })}
            {Toggle('Show on the website', edit.visible, set('visible'))}
          </form>
        )}
      </Drawer>
    </div>
  )
}

/* ================================================================ team (leadership page) */
export function Team() {
  const { data, error, reload } = useAsync(() => listTeam({ all: true }), [])
  const [edit, setEdit] = useState(null)
  const toast = useToast()
  const set = (k) => (v) => setEdit((e) => ({ ...e, [k]: v }))
  async function save(e) {
    e.preventDefault()
    try { await saveTeamMember(edit); toast('Saved'); setEdit(null); reload() } catch (x) { toast(x.message, 'err') }
  }
  return (
    <div>
      <div className="a-head">
        <h1 className="a-title">Team</h1>
        <button className="btn btn--sm" onClick={() => setEdit({ name: '', role: '', title: '', bio: '', photo: '', sort: (data?.length || 0) + 1, visible: true })}><Plus size={16} /> Add a person</button>
      </div>
      <p className="muted">People shown on the Leadership page, in this order. Square, well-lit head-and-shoulders photos work best.</p>
      {error && <div className="notice notice--err">The team table isn’t set up yet. Run the Team SQL in Supabase (see README), then refresh.</div>}
      {data?.length ? (
        <div className="cards cards--kids">
          {data.map((t) => (
            <article key={t.id} className="acard">
              {t.photo ? <img src={t.photo} alt="" /> : <div className="acard__noimg">{t.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</div>}
              <div className="acard__body">
                <h3>{t.name} {!t.visible && <span className="pill">hidden</span>}</h3>
                <p className="muted" style={{ margin: 0 }}>{t.role}</p>
                <div className="acard__actions">
                  <button className="btn btn--sm btn--ghost" onClick={() => setEdit(t)}><Pencil size={15} /> Edit</button>
                  <Confirm text={`Remove ${t.name} from the Leadership page?`} onYes={async () => { await deleteTeamMember(t.id); toast('Removed'); reload() }} />
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : !error && <Empty title="No team members yet">Add the people who lead the foundation.</Empty>}
      <Drawer title={edit?.id ? 'Edit person' : 'Add a person'} open={!!edit} onClose={() => setEdit(null)} footer={<><button className="btn btn--ghost" onClick={() => setEdit(null)}>Cancel</button><button className="btn" form="team-form">Save</button></>}>
        {edit && (
          <form id="team-form" onSubmit={save}>
            {T('Full name', edit.name, set('name'), { required: true })}
            {T('Position', edit.role, set('role'), { required: true, placeholder: 'e.g. Director of Programmes and Projects' })}
            {T('Department or second title (optional)', edit.title, set('title'), { placeholder: 'e.g. Executive Director' })}
            {TA('Responsibilities', edit.bio, set('bio'), { rows: 5 })}
            <ImageField label="Photo" value={edit.photo} onChange={set('photo')} folder="team" hint="Square photo, face centred." />
            {T('Order on the page', edit.sort, set('sort'), { type: 'number', min: 0 })}
            {Toggle('Show on the website', edit.visible, set('visible'))}
          </form>
        )}
      </Drawer>
    </div>
  )
}
