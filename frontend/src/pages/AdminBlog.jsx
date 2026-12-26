import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import * as F from 'react-icons/fa6'
import { APP, api, shrink, uploadUrl } from '../api'
import { clearDraft, loadDraft, saveDraft } from '../draft'
import SeoPreview from '../components/SeoPreview'
import { isSuper } from './AdminTeam'
import { DateTimePick } from '../components/Pick'

const day = s => s ? new Date(String(s).replace(' ', 'T')).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : ''
const EMPTY = { id: 0, title: '', slug: '', category: '', tags: '', excerpt: '', body: '', seoTitle: '', seoDesc: '', status: 'draft', cover: '' }

// Admin -> Blog: list of posts
export function BlogList() {
  const [q, setQ] = useState({ f: '', q: '', p: 1 })
  const [search, setSearch] = useState('')
  const [d, setD] = useState(null)
  const load = useCallback(() => api.get('postList', q).then(setD), [q])
  useEffect(() => { load() }, [load])
  async function del(p) {
    if (!window.confirm(`Delete "${p.title}" permanently?`)) return
    await api.post('postDelete', { id: p.id }); load()
  }
  if (!d) return <div className="spinner" />
  const c = d.counts
  return <>
    <div className="adm-tools">
      <div className="adm-chips">
        {[['', 'All', (+c.published || 0) + (+c.draft || 0)], ['published', 'Published', c.published || 0], ['draft', 'Drafts', c.draft || 0]].map(([k, l, n]) =>
          <button key={k} className={q.f === k ? 'on' : ''} onClick={() => setQ({ ...q, f: k, p: 1 })}>{l}<em>{n}</em></button>)}
      </div>
      <form className="search adm-find" onSubmit={e => { e.preventDefault(); setQ({ ...q, q: search, p: 1 }) }}>
        <F.FaMagnifyingGlass className="adm-find-ic" />
        <input placeholder="Search posts..." value={search} onChange={e => setSearch(e.target.value)} aria-label="Search posts" />
        <button className="btn sm">Search</button>
      </form>
      <div className="bl-acts">
        <Link className="btn sm" to="/admin/blog/new"><F.FaPlus /> New post</Link>
        <a className="btn sm light" href={`${APP.base}blog`}><F.FaArrowUpRightFromSquare /> View blog</a>
      </div>
    </div>
    <div className="adm-list bl-list">
      {d.items.map(p => <div key={p.id} className="bl-row">
        <Link to={`/admin/blog/${p.id}`} className="bl-th" aria-label={`Edit ${p.title || "post"}`}>{p.cover ? <img src={uploadUrl(p.cover)} alt="" loading="lazy" onError={e => { e.currentTarget.style.display = 'none' }} /> : null}<F.FaFileLines /></Link>
        <Link to={`/admin/blog/${p.id}`} className="bl-who">
          <b>{p.title}</b>
          <span className="bl-meta"><span className={`tag ${p.scheduled ? 't-request' : p.status === 'published' ? 't-approved' : 't-draft'}`}>{p.scheduled ? `Goes live ${day(p.published)}` : p.status === 'published' ? `Live · ${day(p.published)}` : 'Draft'}</span>
            {p.category && <small>{p.category}</small>}<small><F.FaEye /> {p.views}</small></span>
        </Link>
        <span className="tm-acts">
          <Link className="tm-ic" to={`/admin/blog/${p.id}`} aria-label="Edit" title="Edit"><F.FaPen /></Link>
          <a className="tm-ic" href={p.url} aria-label="View post" title="View"><F.FaEye /></a>
          {isSuper() && <button className="tm-ic del" onClick={() => del(p)} aria-label="Delete" title="Delete"><F.FaTrashCan /></button>}
        </span>
      </div>)}
      {!d.items.length && <div className="empty">No posts yet - <Link to="/admin/blog/new">write the first one</Link></div>}
    </div>
  </>
}

// Admin -> Blog -> new / edit post. Unsaved text is kept in this browser until Save.
export function BlogEdit() {
  const { id } = useParams()
  const nav = useNavigate()
  const key = 'post:' + (id || 'new')
  const [p, setP] = useState(null)
  const [cats, setCats] = useState([])
  const [cover, setCover] = useState(null) // new cover: { file, url } or 'remove'
  const [dirty, setDirty] = useState(false)
  const [restored, setRestored] = useState(false)
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setP(null); setCover(null); setDirty(false)
    const saved = loadDraft(key)
    api.get('postList', { p: 1 }).then(r => setCats(r.categories)).catch(() => {})
    if (!id) { setP({ ...EMPTY, ...saved }); setRestored(!!saved); return }
    api.get('postGet', { id }).then(r => { setP({ ...r.post, ...saved }); setRestored(!!saved) }).catch(e => setMsg({ err: e.message }))
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (dirty && p) { const t = setTimeout(() => saveDraft(key, p), 400); return () => clearTimeout(t) } }, [p, dirty, key])

  const set = (k, v) => { setP(x => ({ ...x, [k]: v })); setDirty(true) }
  async function save(status) {
    setBusy(true); setMsg(null)
    const fd = new FormData()
    fd.append('post', JSON.stringify({ ...p, status }))
    if (cover?.file) fd.append('cover', cover.file, 'cover.webp')
    if (cover === 'remove') fd.append('removeCover', '1')
    try {
      const r = await api.post('postSave', fd)
      clearDraft(key); setDirty(false); setRestored(false)
      setMsg({ ok: status !== 'published' ? 'Draft saved.' : p.publishAt && new Date(p.publishAt) > new Date() ? 'Scheduled - it goes live on its publish date.' : 'Published - it is live on the blog.' })
      if (!id) nav(`/admin/blog/${r.id}`, { replace: true })
      else { const g = await api.get('postGet', { id }); setP(g.post); setCover(null) }
    } catch (x) { setMsg({ err: x.message }) }
    setBusy(false)
  }

  if (!p) return msg?.err ? <div className="alert err">{msg.err}</div> : <div className="spinner" />
  const coverUrl = cover === 'remove' ? '' : cover?.url || uploadUrl(p.cover)
  const text = p.body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
  return <div>
    <p><Link to="/admin/blog">&larr; All posts</Link></p>
    {restored && <div className="alert ok">Your unsaved changes were kept. <button type="button" className="btn xs light" onClick={() => { clearDraft(key); setRestored(false); setDirty(false); id ? api.get('postGet', { id }).then(r => setP(r.post)) : setP(EMPTY) }}>Discard them</button></div>}
    <div className="post-grid">
      <div className="post-main">
        <textarea className="post-title" rows={2} placeholder="Post title" maxLength={200} value={p.title} onChange={e => set('title', e.target.value.replace(/\n/g, ' '))} />
        <RichEditor value={p.body} onChange={v => set('body', v)} />
        <small className="hint">{text ? text.split(' ').length : 0} words · about {Math.max(1, Math.round((text ? text.split(' ').length : 0) / 200))} min read. Use Heading 2 for main sections - it helps Google.</small>
      </div>
      <aside className="post-side">
        <section className="panel">
          <h3><F.FaPaperPlane /> Publish</h3>
          <p className="hint">Status: <b>{p.status === 'published' ? 'Published' : 'Draft'}</b>{p.url && <> · <a href={p.url}>{p.status === 'published' ? 'View post' : 'Preview'}</a></>}</p>
          <label className="f"><span>Publish date (pick a future date to schedule it)</span>
            <DateTimePick value={p.publishAt ?? (p.published || '').replace(' ', 'T').slice(0, 16)} onChange={v => set('publishAt', v)} /></label>
          {msg && <div className={`alert ${msg.ok ? 'ok' : 'err'}`}>{msg.ok || msg.err}</div>}
          <div className="acts">
            <button className="btn sm" disabled={busy} onClick={() => save('published')}><F.FaPaperPlane /> {p.status === 'published' ? 'Update' : p.publishAt && new Date(p.publishAt) > new Date() ? 'Schedule' : 'Publish'}</button>
            <button className="btn sm light" disabled={busy} onClick={() => save(p.status === 'published' ? 'draft' : 'draft')}>{p.status === 'published' ? 'Unpublish (draft)' : 'Save draft'}</button>
          </div>
        </section>
        <section className="panel">
          <h3><F.FaImage /> Cover image</h3>
          {coverUrl ? <img className="post-cover" src={coverUrl} alt="" /> : <p className="hint">Shown on the blog list and when the post is shared. Best size 1200 × 675.</p>}
          <div className="acts">
            <label className="btn sm light">{coverUrl ? 'Change' : 'Upload'}
              <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={async e => { const f = e.target.files[0] && await shrink(e.target.files[0], 1400); if (f) setCover({ file: f, url: URL.createObjectURL(f) }); e.target.value = '' }} /></label>
            {coverUrl && <button type="button" className="btn sm ghost" onClick={() => setCover('remove')}>Remove</button>}
          </div>
        </section>
        <section className="panel">
          <h3><F.FaTags /> Details</h3>
          <label className="f"><span>Category</span><input list="post-cats" maxLength={60} placeholder="e.g. Guides, Tips, Business" value={p.category} onChange={e => set('category', e.target.value)} />
            <datalist id="post-cats">{cats.map(c => <option key={c} value={c} />)}</datalist></label>
          <label className="f"><span>Tags (comma separated)</span><input maxLength={300} placeholder="nfc card, visiting card" value={p.tags} onChange={e => set('tags', e.target.value)} /></label>
          <label className="f"><span>Short summary</span><textarea rows={3} maxLength={400} placeholder="One or two lines shown on the blog list" value={p.excerpt} onChange={e => set('excerpt', e.target.value)} /></label>
          <label className="f"><span>Link name</span><input maxLength={190} placeholder="auto from the title" value={p.slug} onChange={e => set('slug', e.target.value)} /></label>
        </section>
        <section className="panel">
          <h3><F.FaMagnifyingGlassChart /> SEO (Google)</h3>
          <label className="f"><span>Google title</span><input maxLength={120} placeholder={`${p.title || 'Post title'} | ${APP.siteName}`} value={p.seoTitle} onChange={e => set('seoTitle', e.target.value)} /></label>
          <label className="f"><span>Google description</span><textarea rows={3} maxLength={320} placeholder={p.excerpt || 'From the short summary'} value={p.seoDesc} onChange={e => set('seoDesc', e.target.value)} /></label>
          <SeoPreview title={p.seoTitle || `${p.title || 'Post title'} | ${APP.siteName}`} description={p.seoDesc || p.excerpt || text.slice(0, 158)} url={p.url || `${location.origin}${APP.base}blog/${p.slug || 'your-post'}`} />
        </section>
      </aside>
    </div>
  </div>
}

// simple word-processor box: headings, bold, lists, quote, links, pictures (the server keeps only these)
function RichEditor({ value, onChange }) {
  const box = useRef()
  const range = useRef(null)
  useEffect(() => { if (box.current && box.current.innerHTML !== value) box.current.innerHTML = value || '' }, [value])
  const remember = () => { const s = getSelection(); if (s.rangeCount && box.current.contains(s.anchorNode)) range.current = s.getRangeAt(0).cloneRange() }
  const restore = () => { box.current.focus(); if (range.current) { const s = getSelection(); s.removeAllRanges(); s.addRange(range.current) } }
  const run = (cmd, arg) => { restore(); document.execCommand(cmd, false, arg); onChange(box.current.innerHTML) }
  function link() {
    remember()
    const url = window.prompt('Link address (https://...)', 'https://')
    if (url && url !== 'https://') run('createLink', url)
  }
  async function picture(file) {
    if (!file) return
    const small = await shrink(file, 1400)
    const fd = new FormData(); fd.append('img', small, 'img.webp')
    try { const r = await api.post('blogImg', fd); run('insertImage', r.url) } catch (x) { window.alert(x.message) }
  }
  const tools = [
    [F.FaHeading, 'Heading 2', () => run('formatBlock', 'H2')], [null, 'H3', () => run('formatBlock', 'H3')], [F.FaParagraph, 'Normal text', () => run('formatBlock', 'P')],
    [F.FaBold, 'Bold', () => run('bold')], [F.FaItalic, 'Italic', () => run('italic')],
    [F.FaListUl, 'Bullet list', () => run('insertUnorderedList')], [F.FaListOl, 'Numbered list', () => run('insertOrderedList')],
    [F.FaQuoteLeft, 'Quote', () => run('formatBlock', 'BLOCKQUOTE')], [F.FaLink, 'Link', link], [F.FaLinkSlash, 'Remove link', () => run('unlink')],
    [F.FaMinus, 'Line', () => run('insertHorizontalRule')], [F.FaEraser, 'Clear formatting', () => run('removeFormat')],
    [F.FaRotateLeft, 'Undo', () => run('undo')], [F.FaRotateRight, 'Redo', () => run('redo')],
  ]
  return <div className="rte-wrap">
    <div className="rte-bar" onMouseDown={e => e.preventDefault()}>
      {tools.map(([I, l, fn]) => <button key={l} type="button" title={l} aria-label={l} onClick={fn}>{I ? <I /> : <b>{l}</b>}</button>)}
      <label title="Add picture" aria-label="Add picture"><F.FaImage /><input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e => { remember(); picture(e.target.files[0]); e.target.value = '' }} /></label>
    </div>
    <div ref={box} className="rte" contentEditable suppressContentEditableWarning data-ph="Start writing your post..."
      onFocus={() => document.execCommand('defaultParagraphSeparator', false, 'p')} onKeyUp={remember} onMouseUp={remember}
      onInput={() => onChange(box.current.innerHTML)} />
  </div>
}
