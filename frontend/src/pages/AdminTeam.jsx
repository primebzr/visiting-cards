import { useCallback, useEffect, useState } from 'react'
import * as F from 'react-icons/fa6'
import { api, apiUrl } from '../api'
import { Failed } from './Admin'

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

  return <>
    <div className="team-head">
      <p className="hint"><b>Super Admin</b> can do everything: team, SEO, Claude Help, activity log, deleting and export.
        <br /><b>Admin</b> handles the daily work: cards, requests, reviews and blog posts (but cannot delete or change settings).</p>
      <button className="btn sm" onClick={() => { setMsg(null); setEdit({ email: '', name: '', role: 'admin', active: 1, password: '' }) }}><F.FaUserPlus /> Add login</button>
    </div>
    {msg && <div className={`alert ${msg.ok ? 'ok' : 'err'}`} onClick={() => setMsg(null)}>{msg.ok || msg.err}</div>}

    {edit && <form className="panel team-form" onSubmit={save}>
      <h3>{edit.id ? <><F.FaPen /> Edit login</> : <><F.FaUserPlus /> New login</>}</h3>
      <div className="team-grid">
        <label className="f"><span>Email *</span><input type="email" required value={edit.email} onChange={e => setEdit({ ...edit, email: e.target.value })} /></label>
        <label className="f"><span>Name</span><input maxLength={80} value={edit.name} onChange={e => setEdit({ ...edit, name: e.target.value })} /></label>
        <label className="f"><span>Role</span><select value={edit.role} onChange={e => setEdit({ ...edit, role: e.target.value })}>
          <option value="admin">Admin</option><option value="superadmin">Super Admin</option></select></label>
        <label className="f"><span>{edit.id ? 'New password (empty = keep)' : 'Password * (8+ characters)'}</span>
          <input type="password" autoComplete="new-password" minLength={8} required={!edit.id} value={edit.password} onChange={e => setEdit({ ...edit, password: e.target.value })} /></label>
      </div>
      <label className="check"><input type="checkbox" checked={!!edit.active} onChange={e => setEdit({ ...edit, active: e.target.checked ? 1 : 0 })} /> Can log in</label>
      <div className="acts"><button className="btn sm">Save</button><button type="button" className="btn sm light" onClick={() => setEdit(null)}>Cancel</button></div>
    </form>}

    <div className="adm-list">
      {d.items.map(u => <div key={u.id} className="adm-row team-row">
        <span className="who"><span className={`team-av r-${u.role}`}>{(u.name || u.email)[0].toUpperCase()}</span>
          <span><b>{u.name || u.email}{u.id === d.me && ' (you)'}</b><small>{u.email}</small></span></span>
        <div className="adm-meta">
          <span className={`tag ${u.role === 'superadmin' ? 't-approved' : 't-pending'}`}>{ROLE[u.role]}</span>
          {!u.active && <span className="tag t-rejected">Blocked</span>}
          <small>Last login: {when(u.last_login)}</small>
        </div>
        <div className="acts">
          <button className="btn xs light" onClick={() => { setMsg(null); setEdit({ id: u.id, email: u.email, name: u.name, role: u.role, active: u.active, password: '' }) }}><F.FaPen /> Edit</button>
          {u.id !== d.me && <button className="btn xs light" onClick={() => remove(u)} aria-label="Remove"><F.FaTrash /></button>}
        </div>
      </div>)}
    </div>
  </>
}

// ---------- Super Admin: Claude Help ----------
const CH_STATUS = { open: ['Open', 't-request'], working: ['Claude is working', 't-pending'], fixed: ['Fixed', 't-approved'], closed: ['Closed', 't-draft'] }
const PRIORITY = { urgent: 'Urgent', normal: 'Normal', low: 'Low' }

export function ClaudeHelp() {
  const [d, setD] = useState(null)
  const [f, setF] = useState({ title: '', body: '', priority: 'normal', page: '' })
  const [files, setFiles] = useState([])
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const [open, setOpen] = useState(0)
  const load = useCallback(() => api.get('chList').then(setD).catch(e => setD({ error: e.message })), [])
  useEffect(() => { load(); const t = setInterval(load, 60000); return () => clearInterval(t) }, [load])

  async function add(e) {
    e.preventDefault(); setBusy(true); setMsg(null)
    const fd = new FormData()
    Object.entries(f).forEach(([k, v]) => fd.append(k, v))
    files.forEach(x => fd.append('files[]', x))
    try { const r = await api.post('chAdd', fd); setF({ title: '', body: '', priority: 'normal', page: '' }); setFiles([]); setMsg({ ok: `Sent as #${r.id}. Claude checks every few minutes.` }); load() }
    catch (x) { setMsg({ err: x.message }) }
    setBusy(false)
  }
  if (!d) return <div className="spinner" />
  if (d.error) return <Failed msg={d.error} retry={load} />
  const c = d.counts || {}

  return <>
    <div className="ch-stats">
      {Object.entries(CH_STATUS).map(([k, [l, t]]) => <span key={k} className={`tag ${t}`}>{l}: {c[k] || 0}</span>)}
    </div>
    <form className="panel ch-form" onSubmit={add}>
      <h3><F.FaRobot /> Ask Claude to fix or build something</h3>
      <p className="hint">Write in Hindi, Hinglish or English. Add screenshots if it helps. Claude reads new queries every few minutes, fixes the site and writes back here.</p>
      <label className="f"><span>Short title *</span><input required maxLength={160} placeholder="e.g. Home page button is not working" value={f.title} onChange={e => setF({ ...f, title: e.target.value })} /></label>
      <label className="f"><span>What should be done? *</span><textarea required rows={5} maxLength={8000} placeholder="Explain what is wrong or what you want..." value={f.body} onChange={e => setF({ ...f, body: e.target.value })} /></label>
      <div className="team-grid">
        <label className="f"><span>Page link (optional)</span><input maxLength={255} placeholder="https://visiting.primebzr.com/..." value={f.page} onChange={e => setF({ ...f, page: e.target.value })} /></label>
        <label className="f"><span>Priority</span><select value={f.priority} onChange={e => setF({ ...f, priority: e.target.value })}>
          {Object.entries(PRIORITY).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
      </div>
      <label className="ch-files"><F.FaPaperclip /> {files.length ? `${files.length} file(s) attached` : 'Attach screenshots or PDF (up to 6)'}
        <input type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf" hidden onChange={e => setFiles([...e.target.files].slice(0, 6))} /></label>
      {msg && <div className={`alert ${msg.ok ? 'ok' : 'err'}`}>{msg.ok || msg.err}</div>}
      <button className="btn" disabled={busy}>{busy ? 'Sending...' : <><F.FaPaperPlane /> Send to Claude</>}</button>
    </form>

    <h3 className="adm-sub">Your queries</h3>
    {!d.items.length && <p className="hint">No queries yet.</p>}
    <div className="ch-list">
      {d.items.map(q => <Query key={q.id} q={q} open={open === q.id} toggle={() => setOpen(open === q.id ? 0 : q.id)} reload={load} />)}
    </div>
  </>
}

function Query({ q, open, toggle, reload }) {
  const [reply, setReply] = useState('')
  const [files, setFiles] = useState([])
  const [err, setErr] = useState('')
  const [s, t] = CH_STATUS[q.status] || CH_STATUS.open
  async function send(e) {
    e.preventDefault(); setErr('')
    const fd = new FormData(); fd.append('id', q.id); fd.append('text', reply); files.forEach(x => fd.append('files[]', x))
    try { await api.post('chReply', fd); setReply(''); setFiles([]); reload() } catch (x) { setErr(x.message) }
  }
  const setStatus = status => api.post('chStatus', { id: q.id, status }).then(reload).catch(x => setErr(x.message))
  return <section className={`panel ch-q ${open ? 'open' : ''}`}>
    <button type="button" className="ch-q-head" onClick={toggle} aria-expanded={open}>
      <b>#{q.id} {q.title}</b>
      <span className={`tag ${t}`}>{s}</span>
      {q.priority !== 'normal' && <span className={`tag ${q.priority === 'urgent' ? 't-rejected' : 't-draft'}`}>{PRIORITY[q.priority]}</span>}
      <small>{q.created}</small>
    </button>
    {open && <div className="ch-q-body">
      {q.page && <p className="hint"><F.FaLink /> <a href={q.page} target="_blank" rel="noopener">{q.page}</a></p>}
      <pre className="ch-text">{q.body}</pre>
      {q.files.length > 0 && <div className="ch-thumbs">{q.files.map(x => <a key={x.file} href={apiUrl('chFile', { f: x.file })} target="_blank" rel="noopener">
        {x.file.endsWith('.pdf') ? <span className="ch-pdf"><F.FaFilePdf /> {x.name}</span> : <img src={apiUrl('chFile', { f: x.file })} alt={x.name} loading="lazy" />}</a>)}</div>}
      {q.note && <div className="ch-note"><b><F.FaRobot /> Claude</b><pre className="ch-text">{q.note}</pre></div>}
      <form onSubmit={send} className="ch-reply">
        <textarea rows={2} required maxLength={4000} placeholder="Reply or ask for a change (opens the query again)" value={reply} onChange={e => setReply(e.target.value)} />
        <div className="acts">
          <label className="btn sm light"><F.FaPaperclip /> {files.length || ''}<input type="file" multiple hidden accept="image/jpeg,image/png,image/webp,application/pdf" onChange={e => setFiles([...e.target.files].slice(0, 6))} /></label>
          <button className="btn sm"><F.FaReply /> Send reply</button>
          {q.status !== 'closed' ? <button type="button" className="btn sm ghost" onClick={() => setStatus('closed')}><F.FaCheck /> Close</button>
            : <button type="button" className="btn sm ghost" onClick={() => setStatus('open')}>Open again</button>}
        </div>
        {err && <div className="alert err">{err}</div>}
      </form>
    </div>}
  </section>
}
