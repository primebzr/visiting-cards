import { useCallback, useEffect, useRef, useState } from 'react'
import * as F from 'react-icons/fa6'
import { api, apiUrl } from '../api'
import { Failed } from './Admin'
import { Link } from 'react-router-dom'

// who is logged in (set once by the admin panel after it loads)
export const me = { role: '', name: '', email: '' }
export const isSuper = () => me.role === 'superadmin'

const ROLE = { superadmin: 'Super Admin', admin: 'Admin' }
const when = s => s ? new Date(String(s).replace(' ', 'T')).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : 'Never'

// ---------- Super Admin: Team (who can log in) ----------
export function Team() {
  const [d, setD] = useState(null)
  const [edit, setEdit] = useState(null)
  const [msg, setMsg] = useState(null)
  const load = useCallback(() => api.get('team').then(setD).catch(e => setD({ error: e.message })), [])
  useEffect(() => { load() }, [load])
  if (!d) return <div className="spinner" />
  if (d.error) return <Failed msg={d.error} retry={load} />

  async function save(e) {
    e.preventDefault()
    try { await api.post('teamSave', edit); setEdit(null); setMsg({ ok: 'Saved' }); load() } catch (x) { setMsg({ err: x.message }) }
  }
  async function remove(u) {
    if (!window.confirm(`Remove ${u.email}? They will not be able to log in.`)) return
    try { await api.post('teamDelete', { id: u.id }); load() } catch (x) { setMsg({ err: x.message }) }
  }

  const close = () => setEdit(null)
  return <>
    <div className="tm-top">
      <div className="tm-roles">
        <div><span className="tm-badge sup"><F.FaCrown /></span><span><b>Super Admin</b><small>Everything: team, SEO, payments, Claude Help, activity log, delete and export</small></span></div>
        <div><span className="tm-badge"><F.FaUser /></span><span><b>Admin (customer)</b><small>Sees and edits only their own cards, with those cards' reviews and enquiries. Give a card to them from the card's Publish step</small></span></div>
      </div>
      <button className="btn" onClick={() => { setMsg(null); setEdit({ email: '', name: '', role: 'admin', active: 1, password: '' }) }}><F.FaUserPlus /> Add login</button>
    </div>
    {msg && <div className={`alert ${msg.ok ? 'ok' : 'err'}`} onClick={() => setMsg(null)}>{msg.ok || msg.err}</div>}

    <div className="tm-list">
      {d.items.map(u => <div key={u.id} className={`tm-row ${u.active ? '' : 'off'}`}>
        <span className={`team-av r-${u.role}`}>{(u.name || u.email)[0].toUpperCase()}</span>
        <span className="tm-who">
          <b>{u.name || u.email}{u.id === d.me && <em className="tm-you">You</em>}</b>
          <small>{u.email}</small>
          <span className="tm-meta"><span className={`tag ${u.role === 'superadmin' ? 't-approved' : 't-pending'}`}>{ROLE[u.role]}</span>
            {!u.active && <span className="tag t-rejected">Blocked</span>}
            {u.role === 'admin' && <Link className="tm-cards" to={`/admin/cards?o=${u.id}`}><F.FaIdCard /> {u.cards} card{u.cards === 1 ? '' : 's'}</Link>}
            <small><F.FaClock /> {u.last_login ? `Last login ${when(u.last_login)}` : 'Never logged in'}</small></span>
        </span>
        <span className="tm-acts">
          <button className="tm-ic" onClick={() => { setMsg(null); setEdit({ id: u.id, email: u.email, name: u.name, role: u.role, active: u.active, password: '' }) }} aria-label={`Edit ${u.email}`} title="Edit"><F.FaPen /></button>
          {u.id !== d.me && <button className="tm-ic del" onClick={() => remove(u)} aria-label={`Remove ${u.email}`} title="Remove"><F.FaTrashCan /></button>}
        </span>
      </div>)}
    </div>

    {edit && <TeamForm edit={edit} setEdit={setEdit} save={save} close={close} self={edit.id === d.me} msg={msg} />}
  </>
}

// add / edit a login, in a pop-up (a sheet from the bottom on a phone)
function TeamForm({ edit, setEdit, save, close, self, msg }) {
  const [show, setShow] = useState(false)
  const set = (k, v) => setEdit({ ...edit, [k]: v })
  useEffect(() => { const o = document.body.style.overflow; document.body.style.overflow = 'hidden'; const esc = e => e.key === 'Escape' && close(); addEventListener('keydown', esc); return () => { document.body.style.overflow = o; removeEventListener('keydown', esc) } }, [close])
  return <div className="tm-bg" onClick={close}>
    <form className="tm-pop" onSubmit={save} onClick={e => e.stopPropagation()} role="dialog" aria-label={edit.id ? 'Edit login' : 'New login'}>
      <div className="tm-pop-head">
        <span className="tm-badge sup">{edit.id ? <F.FaUserPen /> : <F.FaUserPlus />}</span>
        <span><b>{edit.id ? 'Edit login' : 'New login'}</b><small>{edit.id ? edit.email : 'They log in with this email and password'}</small></span>
        <button type="button" className="tm-x" onClick={close} aria-label="Close"><F.FaXmark /></button>
      </div>
      <div className="tm-pop-body">
        <label className="f"><span>Email *</span><input type="email" required autoComplete="off" value={edit.email} onChange={e => set('email', e.target.value)} placeholder="name@gmail.com" /></label>
        <label className="f"><span>Name</span><input maxLength={80} value={edit.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Rahul" /></label>
        <div className="f"><span>Role</span>
          <div className="tm-pick" role="radiogroup" aria-label="Role">
            {[['admin', 'Admin', 'Customer - own cards only', F.FaUser], ['superadmin', 'Super Admin', 'Everything', F.FaCrown]].map(([k, l, sub, I]) =>
              <button type="button" key={k} role="radio" aria-checked={edit.role === k} className={edit.role === k ? 'on' : ''} disabled={self && k === 'admin'} onClick={() => set('role', k)}>
                <I /><span><b>{l}</b><small>{sub}</small></span>{edit.role === k && <F.FaCircleCheck className="tm-on" />}</button>)}
          </div>
          {self && <small className="tm-note">You cannot take away your own Super Admin role.</small>}
        </div>
        <label className="f"><span>{edit.id ? 'New password (leave empty to keep the old one)' : 'Password * (8+ characters)'}</span>
          <span className="tm-pw"><input type={show ? 'text' : 'password'} autoComplete="new-password" minLength={8} required={!edit.id} value={edit.password} onChange={e => set('password', e.target.value)} />
            <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <F.FaEyeSlash /> : <F.FaEye />}</button></span></label>
        <label className="tm-sw"><span><b>Can log in</b><small>{edit.active ? 'This login works' : 'Blocked - cannot log in'}</small></span>
          <input type="checkbox" className="sw" disabled={self} checked={!!edit.active} onChange={e => set('active', e.target.checked ? 1 : 0)} /></label>
        {msg?.err && <div className="alert err">{msg.err}</div>}
      </div>
      <div className="tm-pop-foot"><button type="button" className="btn light" onClick={close}>Cancel</button><button className="btn"><F.FaCheck /> {edit.id ? 'Save changes' : 'Add login'}</button></div>
    </form>
  </div>
}

// ---------- Super Admin: Claude Help (same layout as PrimeBzr's Claude Help) ----------
const CH_STATUS = { open: ['Waiting', 't-pending'], working: ['Claude is working', 't-request'], fixed: ['Fixed - please check', 't-approved'], closed: ['Done', 't-draft'] }
const ago = t => {
  const s = Math.max(0, Date.now() / 1000 - t)
  if (s < 60) return 'just now'
  for (const [n, u] of [[86400 * 30, 'month'], [86400, 'day'], [3600, 'hour'], [60, 'min']]) if (s >= n) { const k = Math.floor(s / n); return `${k} ${u}${k > 1 ? 's' : ''} ago` }
}
// "[25 Dec 2026, 09:40 AM] note" -> ['25 Dec 2026, 09:40 AM', 'note']
const stamp = t => { const m = /^\[([^\]\n]{5,40})\]\s*/.exec(t); return m ? [m[1], t.slice(m[0].length).trim()] : ['', t] }
const typing = () => [...document.querySelectorAll('.ch-page textarea')].some(x => x.value.trim())

export function ClaudeHelp() {
  const [d, setD] = useState(null)
  const [body, setBody] = useState('')
  const [files, setFiles] = useState([])
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const [page, setPage] = useState(1)
  const fileIn = useRef()
  const top = useRef()
  const load = useCallback(() => api.get('chList', { p: page }).then(setD).catch(e => setD(v => (v && !v.error) ? v : { error: e.message })), [page])
  // checks every 15 s whether Claude wrote back; waits while you are typing so nothing is lost
  useEffect(() => { load(); const t = setInterval(() => { if (!document.hidden && !typing()) load() }, 15000); return () => clearInterval(t) }, [load])

  async function add(e) {
    e.preventDefault(); setBusy(true); setMsg(null)
    const fd = new FormData()
    fd.append('body', body)
    files.forEach(x => fd.append('files[]', x))
    try {
      await api.post('chAdd', fd)
      setBody(''); setFiles([]); if (fileIn.current) fileIn.current.value = ''
      setMsg({ ok: 'Saved. Claude checks this page every few minutes, fixes it and writes back here.' }); if (page === 1) load(); else setPage(1)
    } catch (x) { setMsg({ err: x.message }) }
    setBusy(false)
  }
  function go(n) { setPage(n); top.current?.scrollIntoView({ block: 'start' }) }
  if (!d) return <div className="spinner" />
  if (d.error) return <Failed msg={d.error} retry={load} />

  return <div className="ch-page">
    <p className="hint ch-intro">Write what is wrong or what you want. Claude fixes it, checks it on the live site and writes back here.</p>
    <form className="panel ch-form" onSubmit={add}>
      <textarea required rows={4} maxLength={8000} aria-label="What is wrong or what do you want?" placeholder="What is wrong, or what do you want? Any language is fine." value={body} onChange={e => setBody(e.target.value)} />
      <div className="ch-send">
        <input ref={fileIn} className="ch-file-in" type="file" multiple aria-label="Screenshots or files" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={e => setFiles([...e.target.files].slice(0, 6))} />
        <button className="btn" disabled={busy}>{busy ? 'Sending...' : <><F.FaPaperPlane /> Send</>}</button>
      </div>
      <small className="ch-help">Screenshots or files are optional (up to 6, max 8 MB each) and stay private.</small>
      {msg && <div className={`alert ${msg.ok ? 'ok' : 'err'}`}>{msg.ok || msg.err}</div>}
    </form>

    <div className="panel ch-list" ref={top}>
      {!d.items.length && <div className="ch-empty"><F.FaRobot /><p>Nothing yet. Write above when something needs fixing.</p></div>}
      {d.items.map(q => <Query key={q.id} q={q} reload={load} />)}
    </div>
    {d.pages > 1 && <nav className="ch-pages" aria-label="Pages">
      <button className="btn sm light" disabled={d.page <= 1} onClick={() => go(d.page - 1)}><F.FaChevronLeft /> Newer</button>
      <span>Page {d.page} of {d.pages} · {d.total} queries</span>
      <button className="btn sm light" disabled={d.page >= d.pages} onClick={() => go(d.page + 1)}>Older <F.FaChevronRight /></button>
    </nav>}
  </div>
}

function Query({ q, reload }) {
  const [reply, setReply] = useState('')
  const [err, setErr] = useState('')
  const [sending, setSending] = useState(false)
  const [s, t] = CH_STATUS[q.status] || CH_STATUS.open
  // the first message, then each reply / earlier Claude answer in its own bubble
  const parts = q.body.split(/\n\n--- (Reply|Reopened|Claude) \(?(.+?)\)? ---\n/)
  const thread = []
  for (let i = 1; i + 2 < parts.length; i += 3) thread.push([parts[i], parts[i + 1], parts[i + 2] || ''])
  const [noteAt, note] = stamp((q.note || '').trim())
  async function act(e, what) {
    e.preventDefault(); setErr('')
    if (sending) return // one click sends once
    if (what === 'delete' && !confirm('Delete this?')) return
    setSending(true)
    try {
      if (what === 'reply') {
        if (!reply.trim()) return setErr('Write your reply first.')
        const fd = new FormData(); fd.append('id', q.id); fd.append('text', reply)
        await api.post('chReply', fd); setReply('')
      } else if (what === 'close') await api.post('chStatus', { id: q.id, status: 'closed' })
      else if (what === 'delete') await api.post('chDelete', { id: q.id })
      reload()
    } catch (x) { setErr(x.message) }
    setSending(false)
  }
  return <div className="ch-item">
    <div className="ch-top"><span className={`tag ${t}`}>{s}</span><small>{ago(q.createdAt)}</small></div>
    <div className="ch-body">{parts[0]}</div>
    {thread.map(([who, at, text], i) => who === 'Claude'
      ? <div key={i} className="ch-note"><b><F.FaRobot /> Claude <span>· {at}</span></b>{text}</div>
      : <div key={i} className="ch-reply"><small><F.FaReply /> You · {at}</small>{text}</div>)}
    {q.files.length > 0 && <div className="ch-thumbs">{q.files.map(x => <a key={x.file} href={apiUrl('chFile', { f: x.file })} target="_blank" rel="noopener" title={x.name}>
      {x.file.endsWith('.pdf') ? <span className="ch-pdf"><F.FaFilePdf /> {x.name}</span> : <img src={apiUrl('chFile', { f: x.file, t: 1 })} alt={x.name} loading="lazy" decoding="async" />}</a>)}</div>}
    {note && <div className="ch-note"><b><F.FaRobot /> Claude{noteAt && <span> · {noteAt}</span>}</b>{note}</div>}
    <form className="ch-replyform" onSubmit={e => act(e, 'reply')}>
      <textarea rows={2} maxLength={4000} aria-label="Reply to Claude" placeholder={q.status === 'fixed' ? 'Still wrong, or want something more? Write here' : 'Write a reply'} value={reply} onChange={e => setReply(e.target.value)} />
      <div className="ch-acts">
        <button className="btn sm" disabled={sending}>{sending ? 'Sending...' : <><F.FaPaperPlane /> Send reply</>}</button>
        {q.status === 'fixed' && <button type="button" className="btn sm ch-ok" onClick={e => act(e, 'close')}><F.FaCheck /> OK, done</button>}
        <button type="button" className="ch-del" onClick={e => act(e, 'delete')} aria-label="Delete"><F.FaTrashCan /></button>
      </div>
      {err && <div className="alert err">{err}</div>}
    </form>
  </div>
}
