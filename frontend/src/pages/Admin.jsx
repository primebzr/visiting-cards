import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import * as F from 'react-icons/fa6'
import { APP, api, apiUrl, cardFormData, digits, loadConfig, uploadUrl } from '../api'
import { ACTIONS, emptyCard, themeVars } from '../themes'
import CardForm from '../components/CardForm'
import { Stars } from '../components/CardView'
import CardPreview from '../components/CardPreview'
import { cardFromDraft, clearDraft, loadDraft, useCardDraft } from '../draft'
import OwnerLink from '../components/OwnerLink'
import BizSelect from '../components/BizSelect'
import { aboutFor, businessOf, cardForBusiness } from '../businesses'
import NfcCard, { NfcBack } from '../components/NfcCard'
import { downloadCard } from '../cardImage'
import Qr from '../components/Qr'
import InstallButton, { useAppManifest } from '../components/AppInstall'
import AdminSeo from './AdminSeo'
import AdminPay, { PaySettings, InvoiceSettings } from './AdminPay'
import AdminInvoices from './AdminInvoices'
import { BlogEdit, BlogList } from './AdminBlog'
import { ClaudeHelp, Team, isSuper, me } from './AdminTeam'
import './admin.css'
import { MSG, waUrl } from '../messages'
import Pick from '../components/Pick'
import { Breakdown, TrendChart } from '../components/DashCharts'

const STATUS = { pending: 'Pending', approved: 'Approved', rejected: 'Rejected' } // reviews
// cards: request = sent by the owner from "Create My Card", draft = waiting for the owner to fill in details from their link,
// pending = owner sent details from the link, waiting for approval
const CARD_STATUS = { request: 'New request', draft: 'Draft (owner to fill)', pending: 'Waiting for approval', approved: 'Live', rejected: 'Rejected' }
const ENQ_TYPE = { booking: ['Booking', F.FaCalendarCheck], message: ['Message', F.FaEnvelope], callback: ['Call back', F.FaPhoneVolume], order: ['Order', F.FaCartShopping] }
// activity log groups
const ACT = { request: ['Owner requests', F.FaUserPlus], owner: ['Owner updates', F.FaPenToSquare], card: ['Card changes', F.FaIdCard],
  enquiry: ['Customer enquiries', F.FaInbox], review: ['Reviews', F.FaStar], blog: ['Blog', F.FaNewspaper], payment: ['Payments', F.FaIndianRupeeSign], login: ['Logins & team', F.FaRightToBracket], claude: ['Claude Help', F.FaRobot] }
const TITLES = { '': 'Dashboard', cards: 'Cards', new: 'New card', edit: 'Edit card', print: 'Print card', activity: 'Activity log', reviews: 'Reviews', blog: 'Blog', seo: 'SEO', payments: 'Payments', invoices: 'Invoices', settings: 'Settings', team: 'Team', claude: 'Claude Help' }
const waNum = p => { const d = digits(p); return d.length === 10 ? '91' + d : d }
const when = s => new Date(String(s).replace(' ', 'T')).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
const day = s => new Date(String(s).replace(' ', 'T')).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
const createLink = () => `${location.origin}${APP.base}create-my-card`

// Admin panel (an installable app of its own): sidebar on laptop, bottom tabs on phone. Counts refresh every minute.
export default function Admin() {
  const nav = useNavigate()
  const loc = useLocation()
  useAppManifest('admin')
  const [st, setSt] = useState({ loading: true })
  const [dash, setDash] = useState(null)
  const [drawer, setDrawer] = useState(false) // phone: the side menu from the top-right burger
  useEffect(() => { setDrawer(false) }, [loc.pathname, loc.search])
  useEffect(() => {
    if (!drawer) return
    const k = e => e.key === 'Escape' && setDrawer(false)
    document.addEventListener('keydown', k); document.documentElement.classList.add('adm-lock')
    return () => { document.removeEventListener('keydown', k); document.documentElement.classList.remove('adm-lock') }
  }, [drawer])
  useEffect(() => { loadConfig().then(c => { Object.assign(me, { role: c.role, ...c.me }); setSt({ admin: c.admin }) }).catch(e => setSt({ error: e.message })) }, [])
  const loadDash = useCallback(() => api.get('dash').then(setDash).catch(e => setDash(v => v && !v.error ? v : { error: e.message })), [])
  useEffect(() => {
    if (!st.admin) return
    loadDash()
    const t = setInterval(loadDash, 60000)
    return () => clearInterval(t)
  }, [st.admin, loc.pathname, loadDash])

  const todo = dash?.cards && dash.super ? (dash.cards.request || 0) + (dash.cards.pending || 0) : 0 // only the Super Admin handles requests
  const page = loc.pathname.split('/admin')[1]?.split('/')[1] || ''
  useEffect(() => { document.title = `${TITLES[page] ?? 'Admin'} · ${APP.siteName} Admin` }, [page])
  useEffect(() => { navigator.setAppBadge?.(todo).catch(() => {}) }, [todo]) // number on the installed app icon: owner requests to handle

  if (st.loading) return <div className="center-screen"><div className="spinner" /></div>
  if (st.error) return <div className="center-screen"><div className="box narrow"><h2>Server problem</h2><p>{st.error}</p></div></div>
  if (!st.admin) return <Navigate to="/login" replace />

  const logout = () => api.post('logout', {}).then(() => nav('/'))
  const reqTab = page === 'cards' && loc.search.includes('f=request')
  const badge = n => n > 0 && <span className="adm-badge">{n > 99 ? '99+' : n}</span>
  const sup = isSuper()
  // Admin = a customer: only their own cards and those cards' reviews. Super Admin: everything
  // a new card: Super Admin makes it in the editor, an Admin (customer) fills Create My Card - same price for every card, it lands in their account
  const newCard = sup ? '/admin/new' : '/create-my-card'
  const links = [['/admin', 'Dashboard', F.FaGaugeHigh, 0], ['/admin/cards', sup ? 'Cards' : 'My cards', F.FaIdCard, todo], [newCard, 'New card', F.FaPlus, 0],
    sup && ['/admin/activity', 'Activity log', F.FaClockRotateLeft, 0], ['/admin/reviews', 'Reviews', F.FaStar, 0], sup && ['/admin/blog', 'Blog', F.FaNewspaper, 0], sup && ['/admin/payments', 'Payments', F.FaIndianRupeeSign, 0], ['/admin/invoices', 'Invoices', F.FaFileInvoice, 0],
    sup && ['/admin/seo', 'SEO', F.FaMagnifyingGlassChart, 0], sup && ['/admin/team', 'Team', F.FaUsersGear, 0],
    sup && ['/admin/claude', 'Claude Help', F.FaRobot, dash?.super?.claudeOpen || 0], ['/admin/settings', 'Settings', F.FaGear, 0]].filter(Boolean)

  return (
    <div className="site adm">
      <aside className="adm-side">
        <Link to="/admin" className="adm-logo"><img src="brand/emblem-sm.png" alt="" /><span><b>Tip-Top-NFC</b><small>{sup ? 'Super Admin' : 'Admin'} panel</small></span></Link>
        <nav className="adm-nav">
          {links.map(([to, l, I, n]) => <NavLink key={to} to={to} end={to === '/admin'}><I /> {l}{badge(n)}</NavLink>)}
        </nav>
        <div className="adm-side-foot">
          <InstallButton className="btn sm full" />
          <a href={APP.base}><F.FaGlobe /> View website</a>
          <button type="button" onClick={logout}><F.FaRightFromBracket /> Logout</button>
        </div>
      </aside>

      <div className="adm-main">
        <header className="adm-top">
          <img className="adm-top-logo" src="brand/emblem-sm.png" alt="" />
          <h1>{page === 'cards' && !sup ? 'My cards' : TITLES[page] ?? 'Admin'}</h1>
          <form className="adm-search" onSubmit={e => { e.preventDefault(); nav(`/admin/cards?q=${encodeURIComponent(e.target.q.value)}`) }}>
            <F.FaMagnifyingGlass /><input name="q" placeholder={sup ? 'Search cards - name, phone, link' : 'Search my cards'} aria-label="Search cards" />
          </form>
          <Link className="btn sm adm-new" to={newCard}><F.FaPlus /> New card</Link>
          {/* phones: the "More" menu (settings, pages, website, logout) sits here, top right */}
          <button type="button" className={`adm-top-ic ${drawer ? 'active' : ''}`} onClick={() => setDrawer(true)} aria-label="Open menu" aria-expanded={drawer}><F.FaBars /></button>
        </header>
        <main className="adm-body">
          <Routes>
            <Route index element={<Dashboard d={dash} />} />
            <Route path="cards" element={<Cards onChange={loadDash} />} />
            <Route path="new" element={sup ? <Edit onSaved={loadDash} /> : <Navigate to="/admin/cards" replace />} />
            <Route path="edit/:id" element={<Edit onSaved={loadDash} />} />
            <Route path="print/:id" element={<Print />} />
            <Route path="activity" element={sup ? <Activity /> : <Navigate to="/admin" replace />} />
            <Route path="enquiries" element={<Navigate to="/admin/activity" replace />} />
            <Route path="reviews" element={<Reviews />} />
            <Route path="testimonials" element={<Navigate to="/admin/reviews" replace />} />
            <Route path="blog" element={sup ? <BlogList /> : <Navigate to="/admin" replace />} />
            <Route path="blog/new" element={sup ? <BlogEdit /> : <Navigate to="/admin" replace />} />
            <Route path="blog/:id" element={sup ? <BlogEdit /> : <Navigate to="/admin" replace />} />
            <Route path="payments" element={sup ? <AdminPay /> : <Navigate to="/admin" replace />} />
            <Route path="invoices" element={<AdminInvoices />} />
            <Route path="seo" element={sup ? <AdminSeo /> : <Navigate to="/admin" replace />} />
            <Route path="team" element={sup ? <Team /> : <Navigate to="/admin" replace />} />
            <Route path="claude" element={sup ? <ClaudeHelp /> : <Navigate to="/admin" replace />} />
            <Route path="settings" element={<Settings logout={logout} />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        </main>
      </div>

      <nav className="adm-tabs">
        <NavLink to="/admin" end><F.FaGaugeHigh /><span>Home</span></NavLink>
        <Link to="/admin/cards" className={page === 'cards' && !reqTab ? 'active' : ''}><F.FaIdCard /><span>Cards</span></Link>
        <NavLink to={newCard} className="adm-plus"><F.FaPlus /><span>New</span></NavLink>
        {sup ? <Link to="/admin/cards?f=request" className={reqTab ? 'active' : ''}><F.FaUserPlus /><span>Requests</span>{badge(dash?.cards?.request || 0)}</Link>
          : <NavLink to="/admin/reviews"><F.FaStar /><span>Reviews</span></NavLink>}
        {sup ? <NavLink to="/admin/claude"><F.FaRobot /><span>Claude</span>{badge(dash?.super?.claudeOpen || 0)}</NavLink>
          : <NavLink to="/admin/settings"><F.FaCircleUser /><span>Account</span></NavLink>}
      </nav>

      {/* phone side menu: slides in from the right over the page, like an app menu */}
      <div className={`adm-drawer-bg ${drawer ? 'open' : ''}`} onClick={() => setDrawer(false)} aria-hidden="true" />
      <aside className={`adm-drawer ${drawer ? 'open' : ''}`} aria-label="Menu" aria-hidden={!drawer} inert={drawer ? undefined : ''}>
        <div className="adm-drawer-me">
          <span className="st-av">{(me.name || me.email || '?')[0].toUpperCase()}</span>
          <span className="who"><b>{me.name || 'You'}</b><small>{me.email}</small><em>{sup ? 'Super Admin' : 'Admin'}</em></span>
          <button type="button" className="adm-drawer-x" onClick={() => setDrawer(false)} aria-label="Close menu"><F.FaXmark /></button>
        </div>
        <nav className="adm-drawer-nav">
          {links.map(([to, l, I, n]) => <NavLink key={to} to={to} end={to === '/admin'}><I /> {l}{badge(n)}</NavLink>)}
        </nav>
        <div className="adm-drawer-foot">
          <InstallButton className="btn sm full" />
          <a href={APP.base}><F.FaGlobe /> View website</a>
          <button type="button" onClick={logout}><F.FaRightFromBracket /> Logout</button>
        </div>
      </aside>
    </div>
  )
}

// compact pager: ‹ 1 … 4 5 6 … 50 ›
function Pager({ page, pages, go }) {
  const nums = [...new Set([1, page - 1, page, page + 1, pages])].filter(n => n >= 1 && n <= pages).sort((a, b) => a - b)
  return <div className="pager">
    <button disabled={page <= 1} onClick={() => go(page - 1)} aria-label="Previous page">‹</button>
    {nums.map((n, i) => <span key={n}>{i > 0 && n - nums[i - 1] > 1 && '… '}<button className={n === page ? 'on' : ''} onClick={() => go(n)}>{n}</button></span>)}
    <button disabled={page >= pages} onClick={() => go(page + 1)} aria-label="Next page">›</button>
  </div>
}

const Avatar = ({ c }) => <span className="av" style={{ background: c.primary || '#a57d18' }}>{c.photo ? <img src={uploadUrl(c.photo)} alt="" /> : (c.name || c.business || '?')[0]}</span>

// copy text, with a short "Copied" on the button
function CopyBtn({ text, label = 'Copy', className = 'btn sm light' }) {
  const [ok, setOk] = useState(false)
  return <button type="button" className={className} onClick={() => navigator.clipboard?.writeText(text).then(() => { setOk(true); setTimeout(() => setOk(false), 1500) })}>
    {ok ? <><F.FaCheck /> Copied</> : <><F.FaCopy /> {label}</>}</button>
}

// a request failed: say so, with a way to try again (never an endless spinner)
export function Failed({ msg, retry }) {
  return <div className="box narrow adm-failed"><p><F.FaTriangleExclamation /> {msg || 'Could not load. Check the internet connection.'}</p>
    <button className="btn sm" onClick={retry || (() => location.reload())}><F.FaRotateRight /> Try again</button></div>
}

// ---------- dashboard ----------
function Dashboard({ d }) {
  const [copied, setCopied] = useState(false)
  if (!d) return <div className="spinner" />
  if (d.error) return <Failed msg={d.error} />
  const copy = () => navigator.clipboard?.writeText(createLink()).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500) })
  const c = d.cards, s = d.super
  const total = Object.values(c).reduce((a, b) => a + b, 0)
  const hr = new Date().getHours()
  const hello = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening'
  // only what needs a person now; each row opens the right list
  const todo = !s ? [] : [
    [c.request || 0, 'New card requests', d.unfinished ? `${d.unfinished} not finished by the customer` : 'From "Create My Card"', 'cards?f=request', F.FaInbox],
    [c.pending || 0, 'Waiting for your approval', 'Owners sent their details', 'cards?f=pending', F.FaHourglassHalf],
    [c.draft || 0, 'Owner still has to fill', 'Owner link was sent', 'cards?f=draft', F.FaPenToSquare],
    s && [s.payPending, 'UPI payments to check', 'Customer says paid - match the UTR', 'payments', F.FaIndianRupeeSign],
    s && [s.claudeOpen, 'Claude Help open', 'Claude is on it', 'claude', F.FaRobot],
    s && [s.failedLogins, 'Wrong password tries (24h)', 'Check the activity log', 'activity?f=login', F.FaShieldHalved],
  ].filter(x => x && x[0] > 0)
  const stats = [
    s ? ['Live cards', c.approved || 0, `+${d.cardsMonth} in 30 days`, 'cards?f=approved', F.FaCircleCheck, 'ok']
      : ['My live cards', c.approved || 0, `${total} card${total === 1 ? '' : 's'} in all`, 'cards', F.FaCircleCheck, 'ok'],
    ['Card views', d.views, s ? 'All cards together' : 'People who opened your cards', 'cards', F.FaEye, 'info'],
    ['Reviews', d.reviews, `${d.reviewsWeek} this week`, 'reviews', F.FaStar, 'gold'],
    ['Enquiries', d.enqWeek, 'Last 7 days', s ? 'cards?f=approved' : 'cards', F.FaEnvelopeOpenText, 'rose'],
  ]
  const small = [
    ['All cards', total, 'cards'], s && ['Rejected', c.rejected || 0, 'cards?f=rejected'], !s && ['Waiting to go live', (c.pending || 0) + (c.draft || 0) + (c.request || 0), 'cards'],
    isSuper() && ['Activity today', d.today, 'activity'], s && ['Blog posts', s.posts, 'blog'],
    s && ['Paid (30 days)', `₹${(s.paidMonth || 0).toLocaleString('en-IN')}`, 'payments'], s && ['Claude fixed', s.claudeFixed, 'claude'],
  ].filter(Boolean)

  return <div className="dh">
    <section className="dh-hero">
      <div className="dh-hi">
        <small>{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</small>
        <h2>{hello}{me.name ? `, ${me.name}` : ''} <span className="dh-role">{s ? 'Super Admin' : 'Admin'}</span></h2>
        <p>{!s ? 'Your cards, their views, reviews and customer enquiries - all in one place.' : todo.length ? <>You have <b>{todo.reduce((a, t) => a + t[0], 0)}</b> thing{todo.reduce((a, t) => a + t[0], 0) > 1 ? 's' : ''} to look at today.</> : 'All clear - nothing is waiting for you.'}</p>
      </div>
      <div className="dh-acts">
        {s ? <>
          <Link className="dh-btn main" to="/admin/new"><F.FaPlus /> New card</Link>
          <a className="dh-btn" target="_blank" rel="noopener" href={waUrl('', MSG.formInvite(createLink()))}><F.FaWhatsapp /> Send form link</a>
          <button type="button" className="dh-btn" onClick={copy}>{copied ? <><F.FaCheck /> Copied</> : <><F.FaCopy /> Copy form link</>}</button>
        </> : <>
          <Link className="dh-btn main" to="/create-my-card"><F.FaPlus /> New card</Link>
          <Link className="dh-btn" to="/admin/cards"><F.FaIdCard /> My cards</Link>
          <Link className="dh-btn" to="/admin/reviews"><F.FaStar /> Reviews</Link>
        </>}
        <a className="dh-btn" href={APP.base}><F.FaGlobe /> Website</a>
      </div>
    </section>

    <div className="dh-stats">
      {stats.map(([l, n, sub, to, I, tone], i) => <Link key={l} to={`/admin/${to}`} className={`dh-stat ${tone}`} style={{ animationDelay: `${i * 50}ms` }}>
        <i><I /></i><span>{l}</span><b>{n}</b><small>{sub}</small>
      </Link>)}
    </div>

    <div className="dh-charts">
      <TrendChart chart={d.chart} sup={!!s} />
      <Breakdown cards={c} statusNames={CARD_STATUS} chart={d.chart} enqTypes={ENQ_TYPE} />
    </div>

    <div className="dh-grid">
      <div className="dh-col">
        {s && <section className="panel dh-todo">
          <h3><F.FaBell /> Needs you now</h3>
          {!todo.length && <div className="dh-clear"><F.FaCircleCheck /><span><b>All clear</b><small>New requests, approvals and payments show up here.</small></span></div>}
          {todo.map(([n, l, sub, to, I]) => <Link key={l} to={`/admin/${to}`} className="dh-row">
            <i><I /></i><span className="who"><b>{l}</b><small>{sub}</small></span><em>{n}</em><F.FaChevronRight className="dh-go" />
          </Link>)}
        </section>}

        {!s && <section className="panel">
          <h3><F.FaEnvelopeOpenText /> Latest enquiries</h3>
          {!d.latestEnq.length && <p className="hint">No enquiries yet. When a customer books or sends a message from your card, it shows up here (and comes to your email).</p>}
          {d.latestEnq.map(e => { const [tl, TI] = ENQ_TYPE[e.type] || [e.type, F.FaEnvelope]
            return <div key={e.id} className="mini">
            <span className="mini-ic"><TI /></span>
            <span className="who"><b>{e.name || 'Customer'}{e.phone && ` · ${e.phone}`}</b><small>{[tl, e.slug && `/${e.slug}`, when(e.created)].filter(Boolean).join(' · ')}</small></span>
            {e.phone && <a className="btn xs light" href={`tel:${e.phone}`} aria-label="Call"><F.FaPhone /></a>}
          </div> })}
        </section>}

        {s && <section className="panel">
          <h3><F.FaInbox /> Latest requests <Link to="/admin/cards?f=request">See all</Link></h3>
          {!d.requests.length && <p className="hint">Nothing waiting. New requests show up here.</p>}
          {d.requests.map(r => <Link key={r.id} to={`/admin/edit/${r.id}`} className="mini">
            <Avatar c={r} />
            <span className="who"><b>{r.business || r.name}</b><small>{[r.business && r.name !== r.business ? r.name : '', r.askType, when(r.created)].filter(Boolean).join(' · ')}</small></span>
            <span className={`tag t-${r.status}`}>{r.status === 'request' && r.askStep !== 'done' ? 'Not finished' : CARD_STATUS[r.status]}</span>
          </Link>)}
        </section>}

        <section className="panel">
          <h3><F.FaClockRotateLeft /> Recent activity {isSuper() && <Link to="/admin/activity">See all</Link>}</h3>
          {!d.activity.length && <p className="hint">Nothing yet.</p>}
          {d.activity.map((a, i) => { const I = (ACT[a.type] || ACT.card)[1]
            return <div key={i} className="mini dh-act">
              <span className="mini-ic"><I /></span>
              <span className="who"><b>{actText(a)}</b><small>{a.card && `${a.card} · `}{when(a.created)}</small></span>
            </div> })}
        </section>
      </div>

      <div className="dh-col">
        <section className="panel dh-nums">
          <h3><F.FaChartPie /> At a glance</h3>
          <div className="dh-small">{small.map(([l, n, to]) => <Link key={l} to={`/admin/${to}`}><b>{n}</b><span>{l}</span></Link>)}</div>
        </section>

        <section className="panel">
          <h3><F.FaChartLine /> Most viewed cards <Link to="/admin/cards?f=approved">See all</Link></h3>
          {!d.top.length && <p className="hint">No live cards yet.</p>}
          {d.top.map((c, i) => <a key={c.id} href={c.url} className="mini">
            <span className="mini-rank">{i + 1}</span><Avatar c={c} />
            <span className="who"><b>{c.business || c.name}</b><small>/{c.slug}</small></span>
            <span className="mini-n"><F.FaEye /> {c.views}</span>
          </a>)}
        </section>

        {s && <section className="panel">
          <h3><F.FaUsersGear /> Team <Link to="/admin/team">Manage</Link></h3>
          {s.team.map(t => <div key={t.email} className="mini">
            <span className={`mini-ic ${t.role === 'superadmin' ? 'dh-sup' : ''}`}>{t.role === 'superadmin' ? <F.FaCrown /> : <F.FaUser />}</span>
            <span className="who"><b>{t.name || t.email}</b><small>{t.role === 'superadmin' ? 'Super Admin' : 'Admin'} · {t.lastLogin ? `last login ${when(t.lastLogin)}` : 'never logged in'}</small></span>
            {!t.active && <span className="tag t-rejected">Blocked</span>}
          </div>)}
        </section>}
      </div>
    </div>
  </div>
}

// ---------- cards ----------
function Cards({ onChange }) {
  const [sp, setSp] = useSearchParams()
  const sup = isSuper()
  const q = { f: sp.get('f') || '', q: sp.get('q') || '', p: +(sp.get('p') || 1), s: sp.get('s') || 'real', o: sp.get('o') || '' }
  const setQ = v => setSp(Object.fromEntries(Object.entries({ ...q, ...v }).filter(([k, x]) => x && x !== 1 && !(k === 's' && x === 'real'))))
  const [search, setSearch] = useState(q.q)
  const [d, setD] = useState(null)
  const [sel, setSel] = useState([])
  const [msg, setMsg] = useState('')
  const [bulk, setBulk] = useState('approved')
  const [payOpen, setPayOpen] = useState(0) // card whose payment box is open

  const load = useCallback(() => api.get('list', { f: q.f, q: q.q, p: q.p, s: q.s, o: q.o }).then(r => { setD(r); setSel([]) }).catch(e => setMsg(e.message)), [q.f, q.q, q.p, q.s, q.o])
  useEffect(() => { load() }, [load])
  useEffect(() => { setSearch(q.q) }, [q.q])

  async function act(ids, action) {
    if (action === 'delete' && !window.confirm(`Delete ${ids.length} card(s) permanently?`)) return
    try { const r = await api.post('bulk', { ids, action }); setMsg(`${r.count} card(s) updated`); load(); onChange() } catch (x) { setMsg(x.message) }
  }
  if (!d) return msg ? <Failed msg={msg} retry={load} /> : <div className="spinner" />
  const s = d.stats
  const count = k => k ? s[k] || 0 : ['request', 'draft', 'pending', 'approved', 'rejected'].reduce((a, x) => a + (s[x] || 0), 0)
  const ownerName = id => { const o = (d.owners || []).find(x => x.id === id); return o ? o.name || o.email : '' }

  return <>
    {!sup && <div className="my-new">
      <p className="hint">Your cards. Edit the details any time - changes show on the card straight away. Need another card? Tap New card - every card has the same price and it comes into your account. To change a card link, message us.</p>
    </div>}
    {sup && q.o !== '' && <div className="alert ok">Cards of <b>{+q.o ? ownerName(+q.o) || 'this customer' : 'nobody (yours)'}</b> <button className="btn xs light" onClick={() => setQ({ o: '', p: 1 })}><F.FaXmark /> Show all</button></div>}
    {sup && <><div className="adm-chips">
      {[['', 'All'], ...Object.entries(CARD_STATUS)].map(([k, l]) => <button key={k} className={q.f === k ? 'on' : ''} onClick={() => setQ({ f: k, p: 1 })}>{l}<em>{count(k)}</em></button>)}
    </div>
    <div className="adm-chips adm-chips-sm" aria-label="Which cards">
      {[['real', 'Customers'], ['sample', 'Sample cards'], ['all', 'Both']].map(([k, l]) => <button key={k} className={q.s === k ? 'on' : ''} onClick={() => setQ({ s: k, p: 1 })}>{l}</button>)}
    </div></>}
    <div className="adm-tools">
      <form className="search adm-find" onSubmit={e => { e.preventDefault(); setQ({ q: search, p: 1 }) }}>
        <F.FaMagnifyingGlass className="adm-find-ic" />
        <input placeholder="Search name, phone, link..." value={search} onChange={e => setSearch(e.target.value)} aria-label="Search cards" />
        {q.q ? <button type="button" className="adm-find-x" onClick={() => { setSearch(''); setQ({ q: '', p: 1 }) }} aria-label="Clear search"><F.FaXmark /></button> : null}
        <button className="btn sm">Search</button>
      </form>
      <div className="adm-tools2">
        {sup && <label className="check adm-all"><input type="checkbox" checked={!!d.items.length && sel.length === d.items.length} onChange={e => setSel(e.target.checked ? d.items.map(i => i.id) : [])} /> Select all</label>}
        <span className="adm-count">{d.total ?? d.items.length} card{(d.total ?? d.items.length) === 1 ? '' : 's'}</span>
        {sup && <a className="btn xs light" href={apiUrl('csv')}><F.FaFileCsv /> CSV</a>}
      </div>
    </div>
    {msg && <div className="alert ok" onClick={() => setMsg('')}>{msg}</div>}

    <div className="adm-list">
      {d.items.map(c => <div key={c.id} className={`adm-row card-row ${sup ? '' : 'no-sel'} ${sel.includes(c.id) ? 'sel' : ''}`}>
        {sup && <input type="checkbox" aria-label="Select" checked={sel.includes(c.id)} onChange={e => setSel(e.target.checked ? [...sel, c.id] : sel.filter(x => x !== c.id))} />}
        <Link to={`/admin/edit/${c.id}`} className="who"><Avatar c={c} /><span><b>{c.business || c.name || 'No name yet'}</b><small>{c.name}{c.phone && ` · ${c.phone}`} · /{c.slug}</small></span></Link>
        <div className="adm-meta">
          <span className={`tag t-${c.status}`}>{CARD_STATUS[c.status]}</span>{c.sample && <span className="tag t-draft">Sample</span>}
          {sup && <button type="button" className={`tag t-pay ${payTag(c.pay)[1]}`} onClick={() => setPayOpen(payOpen === c.id ? 0 : c.id)} aria-expanded={payOpen === c.id} title="Payment details"><F.FaIndianRupeeSign /> {payTag(c.pay)[0]}</button>}
          {sup && !c.owner && c.account && <span className="tag t-acct" title="Account email given in the form - not given to a login yet"><F.FaCircleUser /> {c.account}</span>}
          {sup && c.owner > 0 && <button type="button" className="tag t-owner" onClick={() => setQ({ o: String(c.owner), p: 1 })} title="Show this customer's cards"><F.FaUser /> {ownerName(c.owner)}</button>}
          {c.status === 'request' && c.askStep !== 'done' && <small className="warn-txt">Form not finished ({c.askStep || 1}/4)</small>}
          <small><F.FaEye /> {c.views} · {day(c.created)}</small>
        </div>
        <div className="acts">
          {sup && c.status !== 'approved' && <button className="btn xs" onClick={() => act([c.id], 'approved')}><F.FaCheck /> Make live</button>}
          <Link className="btn xs light" to={`/admin/edit/${c.id}`}><F.FaPen /> Edit</Link>
          {sup && c.status !== 'approved' && <OwnerLink id={c.id} name={c.name} />}
          {sup ? c.phone && <a className="btn xs light" href={`https://wa.me/${waNum(c.phone)}`} target="_blank" rel="noopener" aria-label="WhatsApp owner"><F.FaWhatsapp /><span className="lbl">WhatsApp</span></a>
            : <a className="btn xs light" href={waUrl('', c.url)} target="_blank" rel="noopener" aria-label="Share card on WhatsApp"><F.FaWhatsapp /><span className="lbl">Share</span></a>}
          <a className="btn xs light" href={c.url} aria-label="Open card"><F.FaEye /><span className="lbl">Open</span></a>
          <Link className="btn xs light" to={`/admin/print/${c.id}`}><F.FaPrint /> Print</Link>
          {c.inv > 0 && <a className="btn xs light" href={apiUrl('invoice', { id: c.inv })} target="_blank" rel="noopener" title="Invoice of the payment (print or save as PDF)"><F.FaFileInvoice /><span className="lbl">Invoice</span></a>}
          {sup && c.status !== 'rejected' && <button className="btn xs light bad" onClick={() => window.confirm(`Reject "${c.business || c.name || c.slug}"? The card goes offline. You can make it live again later.`) && act([c.id], 'rejected')} title="Reject - hide this card"><F.FaBan /><span className="lbl">Reject</span></button>}
          {isSuper() && <button className="btn xs light bad" onClick={() => act([c.id], 'delete')} title="Delete this card for ever"><F.FaTrash /><span className="lbl">Delete</span></button>}
        </div>
        {sup && payOpen === c.id && <PayBox c={c} onDone={pay => setD(v => ({ ...v, items: v.items.map(x => x.id === c.id ? { ...x, pay } : x) }))} />}
      </div>)}
      {!d.items.length && <div className="empty">{sup ? 'No cards found' : 'No cards yet. Tap New card to fill your details - your card shows here once we approve it.'}</div>}
    </div>
    {d.pages > 1 && <Pager page={q.p} pages={d.pages} go={p => setQ({ p })} />}

    {sup && sel.length > 0 && <div className="adm-bulk">
      <b>{sel.length} selected</b>
      <div className="adm-bulk-pick"><Pick className="pk-sm" value={bulk} onChange={setBulk} title="Do this with the selected cards" aria-label="Action"
        options={[['approved', 'Make live'], ['pending', 'Set waiting'], ['draft', 'Set draft'], ['rejected', 'Reject'], ...(isSuper() ? [['delete', 'Delete']] : [])]} /></div>
      <button className="btn sm" onClick={() => act(sel, bulk)}>Apply</button>
      <button className="adm-bulk-x" onClick={() => setSel([])} aria-label="Cancel"><F.FaXmark /></button>
    </div>}
  </>
}

// a business type picked for an owner's request: design, buttons and starter items come from the type, the owner's own details stay
const OWNER_KEYS = ['name', 'title', 'business', 'phone', 'whatsapp', 'email', 'website', 'address', 'mapUrl', 'about', 'instagram', 'facebook', 'youtube',
  'photo', 'logo', 'icon', 'askType', 'askNote', 'askStep', '_files', '_blobs']
// payment of a card on the Cards list: [label, colour class]
const PAY_ST = { claimed: 'To check', verified: 'Received', paid: 'Paid online', failed: 'Not received' }
const PAY_HOW = { razorpay: 'Online (Razorpay)', upi: 'UPI', bank: 'Bank transfer', cash: 'Cash' }
function payTag(p) {
  if (!p) return ['Not paid', 't-draft']
  if (p.status === 'claimed') return ['Payment to check', 't-pending']
  if (p.status === 'failed') return ['Not received', 't-rejected']
  return [`Paid ₹${(p.amount || 0).toLocaleString('en-IN')}`, 't-approved']
}
// Super Admin: see the payment of a card, change its reference (UTR / payment ID) and status - or add a payment taken outside the website
function PayBox({ c, onDone }) {
  const p = c.pay
  const [f, setF] = useState({ ref: p?.ref || '', status: p ? p.status : 'verified', method: 'upi', amount: '' })
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)
  async function save(e) {
    e.preventDefault(); setBusy(true); setMsg(null)
    try { const r = await api.post('payEdit', { id: p?.id || 0, cardId: c.id, ...f }); onDone(r.pay); setF(v => ({ ...v, ref: r.pay.ref, status: r.pay.status })); setMsg({ ok: 'Saved' }) } catch (x) { setMsg({ err: x.message }) }
    setBusy(false)
  }
  const sts = p?.method === 'razorpay' ? ['paid', 'failed'] : ['claimed', 'verified', 'failed']
  return <form className="pay-box" onSubmit={save}>
    {p ? <div className="pay-info">
      <span><small>Amount</small><b>₹{(p.amount || 0).toLocaleString('en-IN')}</b></span>
      <span><small>Paid by</small><b>{PAY_HOW[p.method] || p.method}</b></span>
      <span><small>Date</small><b>{when(p.created)}</b></span>
      <span><small>Status</small><b>{PAY_ST[p.status] || p.status}</b></span>
      {p.email && <span className="wide"><small>Payer email</small><b>{p.email}</b></span>}
    </div> : <p className="hint">No payment for this card yet. Paid by UPI, bank or cash outside the website? Add it here.</p>}
    <div className="pay-edit">
      {!p && <label className="f"><span>Paid by</span><Pick value={f.method} title="Paid by" onChange={v => setF({ ...f, method: v })} options={[['upi', 'UPI'], ['bank', 'Bank transfer'], ['cash', 'Cash']]} /></label>}
      {!p && <label className="f"><span>Amount (₹)</span><input type="number" min={1} max={100000} placeholder="Card price" value={f.amount} onChange={e => setF({ ...f, amount: e.target.value })} /></label>}
      <label className="f"><span>{p?.method === 'razorpay' ? 'Razorpay payment ID' : 'UTR / reference no.'}</span><input maxLength={40} placeholder={p?.method === 'razorpay' ? 'pay_...' : 'from the bank / UPI app'} value={f.ref} onChange={e => setF({ ...f, ref: e.target.value })} /></label>
      <label className="f"><span>Status</span><Pick value={f.status} title="Status" onChange={v => setF({ ...f, status: v })} options={sts.map(s => [s, PAY_ST[s]])} /></label>
    </div>
    {msg && <div className={`alert ${msg.ok ? 'ok' : 'err'}`}>{msg.ok || msg.err}</div>}
    <div className="acts"><button className="btn xs" disabled={busy}><F.FaCheck /> {p ? 'Save payment' : 'Add payment'}</button>
      <Link className="btn xs light" to="/admin/payments"><F.FaListUl /> All payments</Link></div>
  </form>
}

function applyBusiness(card, key) {
  const t = cardForBusiness(key)
  const own = Object.fromEntries(OWNER_KEYS.filter(k => card[k]).map(k => [k, card[k]]))
  const services = card.services?.length ? card.services.map(x => ({ ...x, icon: x.icon || (t.offerType === 'products' ? 'tag' : 'star') })) : t.services
  return { ...emptyCard(businessOf(key).theme), ...t, ...own, services, about: card.about || aboutFor(key, card.business, (card.address || '').split(',').pop().trim()) }
}

// rating summary of a card's approved reviews (for the live preview while editing)
const reviewStats = list => {
  const ok = list.filter(r => r.status === 'approved')
  return { count: ok.length, avg: ok.length ? +(ok.reduce((a, r) => a + r.rating, 0) / ok.length).toFixed(1) : 0 }
}

// ---------- add / edit a card, step by step ----------
// what a card still needs: { step, text, required } - required ones stop saving unless the status is Draft
const NEEDS = { call: ['phone', 'a phone number'], whatsapp: ['whatsapp', 'a WhatsApp or phone number'], email: ['email', 'an email'],
  location: ['address', 'an address or map link'], website: ['website', 'a website'] }
function cardIssues(card) {
  const has = { phone: card.phone, whatsapp: card.whatsapp || card.phone, email: card.email, address: card.address || card.mapUrl, website: card.website }
  const out = []
  if (!card.businessType) out.push({ step: 0, text: 'Choose the type of business' })
  if (!card.name?.trim()) out.push({ step: 2, text: 'Add the name', required: true })
  if (!card.phone?.trim()) out.push({ step: 3, text: 'Add the phone number', required: true })
  if (!(card.photo || card.logo || card._files?.photo || card._files?.logo)) out.push({ step: 1, text: 'Add a photo or logo' })
  for (const a of card.actions || []) if (NEEDS[a] && !has[NEEDS[a][0]])
    out.push({ step: 4, text: `The "${ACTIONS[a]}" button needs ${NEEDS[a][1]} - add it in Contact or choose another button` })
  if (card.ctaType === 'link' && !card.ctaUrl) out.push({ step: 4, text: 'The main button opens a link, but the link is empty' })
  if (!(card.services || []).some(x => x.title?.trim())) out.push({ step: 5, text: 'Add at least one service or product' })
  return out
}
// [key, label, icon, help line, CardForm sections shown in that step]
const ED_STEPS = [
  ['business', 'Business', F.FaStore, 'What kind of business is this? It sets the design, buttons and starter services.'],
  ['design', 'Design', F.FaPalette, 'Pick the colours, then add the photo and logo.', ['design', 'media']],
  ['details', 'Details', F.FaIdCard, 'Name, designation and the short lines shown on the card.', ['basic']],
  ['contact', 'Contact', F.FaPhone, 'How customers reach this business.', ['contact']],
  ['buttons', 'Buttons', F.FaHandPointer, 'The 4 big buttons under the name and the main button.', ['buttons']],
  ['items', 'Services', F.FaBriefcase, 'Your services - each one gets its own page on the card.', ['offer']],
  ['extras', 'Extras', F.FaBullhorn, 'Promo banner, social links and Google (SEO) text - all optional.', ['promo', 'social', 'seo']],
  ['publish', 'Publish', F.FaPaperPlane, 'Status, card link, owner link and reviews. Press Save Card to apply.'],
]
function Edit({ onSaved }) {
  const { id } = useParams()
  const nav = useNavigate()
  const [card, setCard] = useState(null) // new card: chosen in the business picker first
  const [meta, setMeta] = useState({ status: 'draft', slug: '', url: '', owner: 0 })
  const [owners, setOwners] = useState([])
  const [account, setAccount] = useState('') // the account (login) email the customer gave in Create My Card
  const sup = isSuper()
  const [reviews, setReviews] = useState([])
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)
  const [tab, setTab] = useState(1)
  const front = useRef(), back = useRef()
  const [dl, setDl] = useState('')
  useEffect(() => { if (msg?.ok) { const t = setTimeout(() => setMsg(null), 4000); return () => clearTimeout(t) } }, [msg])
  const go = i => { setTab(i); scrollTo({ top: 0, behavior: 'smooth' }) }
  // unsaved changes are kept as a draft in this browser until "Save Card"
  const draftKey = 'admin:' + (id || 'new')
  const [dirty, setDirty] = useState(false)
  const [restored, setRestored] = useState(false)
  const edit = c => { setCard(c); setDirty(true) }
  useCardDraft(draftKey, card, dirty)

  const load = useCallback(() => {
    const saved = loadDraft(draftKey)
    if (!id) { if (saved) cardFromDraft(saved).then(c => { setCard(c); setRestored(true) }); return }
    api.get('get', { id }).then(async d => {
      setCard({ ...emptyCard(d.card.theme), ...d.card, ...(saved ? await cardFromDraft(saved) : {}) })
      setRestored(!!saved)
      setMeta({ status: d.card.status, slug: d.card.slug, url: d.card.url, owner: d.card.owner || 0 })
      setOwners(d.owners || []); setAccount(d.account || '')
      if (d.card.status === 'request') setTab(0) // a new request starts with choosing the business type
      setReviews(d.reviews)
    }).catch(e => setMsg({ err: e.message }))
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setCard(null); setDirty(false); setRestored(false); load() }, [load])
  useEffect(() => { if (sup && !id) api.get('list', { p: 1, f: 'none' }).then(r => setOwners(r.owners || [])).catch(() => {}) }, [sup, id])
  function discard() {
    clearDraft(draftKey); setDirty(false); setRestored(false)
    if (id) load(); else setCard(null)
  }

  async function save(e) {
    e.preventDefault()
    const stop = meta.status !== 'draft' && cardIssues(card).find(x => x.required)
    if (stop) { go(stop.step); return setMsg({ err: `${stop.text} - or set the status to Draft to save without it.` }) }
    setBusy(true); setMsg(null)
    try {
      const r = await api.post('save', await cardFormData(card, { id: id || 0, status: meta.status, slug: meta.slug, owner: meta.owner || 0 }))
      clearDraft(draftKey); setDirty(false); setRestored(false)
      setMsg({ ok: 'Saved!' }); onSaved()
      if (id) load(); else nav(`/admin/edit/${r.id}`)
    } catch (x) { setMsg({ err: x.message }) }
    setBusy(false)
  }
  async function review(rid, action) {
    if (action === 'delete' && !window.confirm('Delete this review?')) return
    try { await api.post('tSet', { id: rid, action }) } catch (x) { setMsg({ err: x.message }) }
    load()
  }

  if (!card && !id) return <div className="admin-new">
    <p><Link to="/admin/cards">&larr; All cards</Link></p>
    <h2>New card - what is the business?</h2>
    <p className="hint">This sets the design, buttons and starter services / products. Then save it as a Draft and send the owner their link, or fill in everything yourself.</p>
    <div className="box"><div className="f"><span>Type of business</span>
      <BizSelect value="" autoOpen onChange={key => edit({ ...emptyCard(businessOf(key).theme), ...cardForBusiness(key) })} /></div></div>
  </div>
  if (!card) return msg?.err ? <div className="alert err">{msg.err}</div> : <div className="spinner" />
  const [key, label, StepIcon, help, sections] = ED_STEPS[tab]
  const issues = cardIssues(card)
  const here = issues.filter(x => x.step === tab)
  async function download(side) {
    setDl(side)
    try { await downloadCard((side === 'front' ? front : back).current.firstChild, `${meta.slug || 'card'}-card-${side}.png`) } finally { setDl('') }
  }
  const biz = businessOf(card.businessType)
  return (
    <form className="editor" onSubmit={save} noValidate>
      <div>
        <div className="ed-head">
          <Link to="/admin/cards" className="ed-back" aria-label="All cards"><F.FaArrowLeft /></Link>
          <div><h2>{id ? card.business || card.name || 'Card' : 'New card'}</h2>
            <small>{biz ? biz.label : 'Business type not set'}{meta.url && <> · <a href={meta.url}>open card</a></>}</small></div>
          <span className={`tag t-${meta.status}`}>{CARD_STATUS[meta.status]}</span>
          {id && <Link className="btn sm light ed-print-btn" to={`/admin/print/${id}`}><F.FaPrint /> Print card</Link>}
        </div>
        {restored && <div className="alert ok">Your unsaved changes were kept. <button type="button" className="btn xs light" onClick={discard}>Discard them</button></div>}

        <ol className="ed-steps">
          {ED_STEPS.map(([k, l, I], i) => { const st = issues.filter(x => x.step === i)
            return <li key={k}><button type="button" className={i === tab ? 'on' : ''} onClick={() => go(i)}>
              <span>{i + 1}</span><I /> {l}
              {i < 7 && <em className={st.some(x => x.required) ? 'bad' : st.length ? 'warn' : 'ok'} title={st.map(x => x.text).join('\n') || 'Done'}>
                {st.some(x => x.required) ? '!' : st.length ? '' : <F.FaCheck />}</em>}</button></li> })}
        </ol>
        <div className="ed-intro"><span><StepIcon /></span><div><b>Step {tab + 1} of {ED_STEPS.length}: {label}</b><p>{key === 'publish' && !sup ? 'Check everything, download the printed card and see your reviews. Press Save Card to apply.' : help}</p></div></div>

        {here.length > 0 && <div className="ed-needs">{here.map(x => <p key={x.text} className={x.required ? 'req' : ''}>
          {x.required ? <F.FaCircleExclamation /> : <F.FaCircleInfo />} {x.text}{x.required && ' (required)'}</p>)}</div>}
        <div className="ed-body" key={key}>
          {key === 'business' && <>
            {(card.askType || card.askNote || meta.status === 'request') && <div className="box ask">
              <h3><F.FaInbox /> Owner's request</h3>
              {meta.status === 'request' && card.askStep !== 'done' && <p className="alert err">The owner has not finished the form yet (stopped at step {card.askStep || 1} of 4). {card.phone && <> Call them on {card.phone} if needed.</>}</p>}
              {card.askType && <p><b>Type of business:</b> {card.askType}</p>}
              {card.askNote && <p><b>Note:</b> {card.askNote}</p>}
              {meta.status === 'request' && biz && <p className="ol-row"><button type="button" className="btn sm" onClick={() => { edit(applyBusiness(card, card.businessType)); go(1) }}>
                <F.FaWandMagicSparkles /> Apply the "{biz.label}" design</button> <span className="hint">the type the owner chose - or choose another below</span></p>}
            </div>}
            <p className="hint">Choosing a type changes the design, buttons and wording. The name, contact details, photos and services already filled in stay as they are.</p>
            <div className="box"><div className="f"><span>Type of business</span>
              <BizSelect value={card.businessType} onChange={k => { edit(applyBusiness(card, k)); go(1) }} /></div></div>
          </>}

          {sections && <CardForm card={card} onChange={edit} admin expanded sections={sections} />}

          {key === 'publish' && <>
            <div className="box">
              <h3 className="ed-h"><F.FaListCheck /> Checklist</h3>
              {issues.length ? issues.map(x => <button type="button" key={x.text} className={`ed-issue ${x.required ? 'req' : ''}`} onClick={() => go(x.step)}>
                {x.required ? <F.FaCircleExclamation /> : <F.FaCircleInfo />}<span>{x.text}</span><b>Step {x.step + 1} <F.FaArrowRight /></b></button>)
                : <p className="ed-allok"><F.FaCircleCheck /> {sup ? 'Everything looks good - set the status to Live and save.' : 'Everything looks good - press Save Card.'}</p>}
            </div>
            <div className="box">
              <h3 className="ed-h"><F.FaIdCard /> Printed PVC card</h3>
              <p className="hint">Made from this card's details and colours. The back is the same {APP.siteName} logo for every card.{!id && ' Save the card first - the QR code needs its link.'}</p>
              <div className="ed-print">
                <div ref={front}><NfcCard card={card} url={meta.url} /></div>
                <div ref={back}><NfcBack /></div>
              </div>
              <div className="acts">
                <button type="button" className="btn sm" disabled={!id || !!dl} onClick={() => download('front')}><F.FaDownload /> {dl === 'front' ? 'Preparing...' : 'Download front'}</button>
                <button type="button" className="btn sm" disabled={!id || !!dl} onClick={() => download('back')}><F.FaDownload /> {dl === 'back' ? 'Preparing...' : 'Download back'}</button>
                {id && <Link className="btn sm light" to={`/admin/print/${id}`}><F.FaPrint /> Print page</Link>}
              </div>
            </div>
            {sup ? <div className="box grid">
              <label className="f full"><span>Card owner (Admin login)</span>
                <Pick value={String(meta.owner || 0)} title="Customer" onChange={v => setMeta({ ...meta, owner: +v })}
                  options={[['0', 'Not given yet - only Super Admin sees it'], ...owners.map(o => [String(o.id), o.name ? `${o.name} (${o.email})` : o.email])]} />
                {/* the card's email already has an Admin login: one tap gives the card to that account  */}
                {!meta.owner && (m => m && <button type="button" className="btn sm owner-match" onClick={() => setMeta({ ...meta, owner: m.id })}>
                  <F.FaUserCheck /> Give to {m.name || m.email} - {account ? 'the account they asked for' : 'same email as the card'}</button>)(owners.find(o => o.email && (account || card.email || '').trim().toLowerCase() === o.email.toLowerCase()))}
                {account && <small className="acct-asked"><F.FaCircleUser /> Account email given in the form: <b>{account}</b>{!owners.some(o => o.email && o.email.toLowerCase() === account) && ' - no login with this email yet (add it in Team, or they can make an account)'}</small>}
                <small className="hint">The card belongs to this Admin (your customer): when they log in they see and edit only their own cards. Super Admin sees every card. A customer who makes an account and fills Create My Card gets their card here on their own. One Admin login can own many cards. Each card can have its own business email - bookings and enquiries of that card go to it. The login email gets account mails (password etc.), and card mails only when the card has no email. {!owners.length && 'No Admin logins yet - add one in Team.'}</small></label>
              <label className="f"><span>Status</span>
                <Pick value={meta.status} title="Status" onChange={v => setMeta({ ...meta, status: v })} options={Object.entries(CARD_STATUS)} /></label>
              <label className="f"><span>Link name (slug)</span><input value={meta.slug} placeholder="auto from business name" onChange={e => setMeta({ ...meta, slug: e.target.value })} /></label>
              <label className="check full"><input type="checkbox" checked={!!card.sample} onChange={e => edit({ ...card, sample: e.target.checked })} />
                Sample card - shown only in the Card Designs slider on the home page (not counted as a customer, hidden from Google and the card directory)</label>
              {meta.url && <p className="hint full">Card link: <a href={meta.url}>{meta.url}</a> · <Link to={`/admin/print/${id}`}>Print card / QR</Link></p>}
              {id ? meta.status !== 'approved' && <p className="hint full ol-row"><OwnerLink id={+id} name={card.name} className="btn sm" /> Send the owner a link to fill in their own details.</p>
                : <p className="hint full">Save the card first - then you can send the owner a link to fill in their details.</p>}
            </div> : <div className="box">
              <p><b>Status:</b> <span className={`tag t-${meta.status}`}>{CARD_STATUS[meta.status]}</span></p>
              {meta.url && <p className="hint">Card link: <a href={meta.url}>{meta.url}</a></p>}
              <p className="hint">Press Save Card to apply your changes. To make the card live or change its link, message us.</p>
            </div>}
            {id && <details open className="sec">
              <summary><F.FaStar /> Reviews ({reviews.length})</summary>
              {!reviews.length && <p className="hint">No reviews yet.</p>}
              {reviews.map(r => <div key={r.id} className="rv">
                <div><b>{r.name}</b> <Stars value={r.rating} size={12} /> <span className={`tag t-${r.status}`}>{STATUS[r.status]}</span><p>{r.text}</p></div>
                <div className="acts">
                  {r.status !== 'approved' && <button type="button" className="btn xs" onClick={() => review(r.id, 'approved')}>Approve</button>}
                  {r.status !== 'rejected' && <button type="button" className="btn xs light" onClick={() => review(r.id, 'rejected')}>Hide</button>}
                  {sup && <button type="button" className="btn xs ghost" onClick={() => review(r.id, 'delete')} aria-label="Delete"><F.FaTrash /></button>}
                </div>
              </div>)}
            </details>}
          </>}
        </div>

        <div className="ed-nav">
          {msg && <p className={`ed-msg ${msg.ok ? 'ok' : 'err'}`}>{msg.ok ? <F.FaCircleCheck /> : <F.FaCircleExclamation />} {msg.ok || msg.err}</p>}
          {tab > 0 && <button type="button" className="btn light" onClick={() => go(tab - 1)}><F.FaArrowLeft /> Back</button>}
          {tab < ED_STEPS.length - 1 && <button type="button" className="btn light" onClick={() => go(tab + 1)}>Next <F.FaArrowRight /></button>}
          <button className="btn save-btn" disabled={busy}>{busy ? 'Saving...' : <><F.FaFloppyDisk /> Save Card</>}</button>
        </div>
      </div>
      <aside className="preview"><CardPreview card={card} url={meta.url} stats={reviewStats(reviews)} /></aside>
    </form>
  )
}

// ---------- activity log: owner requests, card changes, reviews, logins and customer enquiries (those go to the owner by email) ----------
const actText = a => a.type === 'enquiry' && ENQ_TYPE[a.text] ? `New ${ENQ_TYPE[a.text][0].toLowerCase()} from a customer` : a.text

function Activity() {
  const [q, setQ] = useState({ f: '', p: 1 })
  const [d, setD] = useState(null)
  useEffect(() => { api.get('activity', q).then(setD).catch(e => setD({ error: e.message })) }, [q])
  if (!d) return <div className="spinner" />
  if (d.error) return <Failed msg={d.error} retry={() => setQ({ ...q })} />
  const total = Object.values(d.counts).reduce((a, b) => a + b, 0)
  return <>
    <p className="hint">Customer bookings, messages, call backs and orders go straight to the card owner's email (with buttons to mark them Confirmed / Done) - they are listed here only for your records.</p>
    <div className="adm-chips">
      <button className={!q.f ? 'on' : ''} onClick={() => setQ({ f: '', p: 1 })}>All<em>{total}</em></button>
      {Object.entries(ACT).map(([k, [l, I]]) => <button key={k} className={q.f === k ? 'on' : ''} onClick={() => setQ({ f: k, p: 1 })}><I /> {l}<em>{d.counts[k] || 0}</em></button>)}
    </div>
    <div className="adm-list">
      {d.items.map(a => { const I = (ACT[a.type] || ACT.card)[1], e = a.enq
        return <div key={a.id} className={`adm-row act act-${a.type}`}>
          <span className="mini-ic"><I /></span>
          <div className="who"><span>
            <b>{e && ENQ_TYPE[a.text] ? `${ENQ_TYPE[e.type]?.[0] || e.type} from ${e.name}` : a.text}</b>
            <small>{a.cardId ? <Link to={`/admin/edit/${a.cardId}`}>{a.card || 'card'}</Link> : a.card}{(a.cardId || a.card) && ' · '}{when(a.created)}
              {e && ENQ_TYPE[a.text] && <> · <span className="tag">{{ new: 'Received', confirmed: 'Confirmed', done: 'Done', cancelled: 'Cancelled' }[e.status] || e.status}</span></>}</small>
            {e && ENQ_TYPE[a.text] && <span className="enq-det">{[e.phone, e.details.service, e.details.date, e.details.time].filter(Boolean).join(' · ')}
              {e.details.items && <span className="pre">{e.details.items}</span>}
              {e.details.message && <span>{e.type === 'order' ? 'Deliver to: ' : ''}{e.details.message}</span>}</span>}
          </span></div>
        </div> })}
      {!d.items.length && <div className="empty">Nothing here yet</div>}
    </div>
    {d.pages > 1 && <Pager page={q.p} pages={d.pages} go={p => setQ({ ...q, p })} />}
  </>
}

// ---------- reviews of the website and of every card ----------
function Reviews() {
  const [q, setQ] = useState({ f: '', p: 1 })
  const [d, setD] = useState(null)
  const load = useCallback(() => api.get('tList', q).then(setD).catch(e => setD({ error: e.message })), [q])
  useEffect(() => { load() }, [load])
  async function act(id, action) {
    if (action === 'delete' && !window.confirm('Delete this review?')) return
    try { await api.post('tSet', { id, action }) } catch (x) { window.alert(x.message) }
    load()
  }
  if (!d) return <div className="spinner" />
  if (d.error) return <Failed msg={d.error} retry={load} />
  return <>
    <p className="hint">New reviews go live straight away - use Hide or Delete to remove one.</p>
    <div className="adm-chips">
      {[['', 'All'], ['approved', 'Live'], ['rejected', 'Hidden'], ['pending', 'Pending']].map(([k, l]) =>
        <button key={k} className={q.f === k ? 'on' : ''} onClick={() => setQ({ f: k, p: 1 })}>{l}<em>{k ? d.counts[k] || 0 : Object.values(d.counts).reduce((a, b) => a + +b, 0)}</em></button>)}
    </div>
    <div className="adm-list">
      {d.items.map(t => <div key={t.id} className="adm-row rvw">
        <span className="av" style={{ background: '#a57d18' }}>{t.photo ? <img src={uploadUrl(t.photo)} alt="" /> : (t.name || '?')[0]}</span>
        <div className="who"><span>
          <b>{t.name} <Stars value={t.rating} size={12} /></b>
          <small>{t.business && `${t.business} · `}{t.card ? `Card /${t.card}` : 'Website'} · <span className={`tag t-${t.status}`}>{STATUS[t.status]}</span></small>
          {t.title && <b className="rvw-t">{t.title}</b>}<span className="rvw-txt">{t.text}</span>
          {t.photos.length > 0 && <span className="rvw-ph">{t.photos.map(p => <a key={p} href={uploadUrl(p)}><img src={uploadUrl(p)} alt="" /></a>)}</span>}
        </span></div>
        <div className="acts">
          {t.status !== 'approved' && <button className="btn xs" onClick={() => act(t.id, 'approved')}>Show</button>}
          {t.status !== 'rejected' && <button className="btn xs light" onClick={() => act(t.id, 'rejected')}>Hide</button>}
          {isSuper() && <button className="btn xs ghost" onClick={() => act(t.id, 'delete')} aria-label="Delete"><F.FaTrash /></button>}
        </div>
      </div>)}
      {!d.items.length && <div className="empty">No reviews here</div>}
    </div>
    {d.pages > 1 && <Pager page={q.p} pages={d.pages} go={p => setQ({ ...q, p })} />}
  </>
}

// ---------- settings ----------
function Settings({ logout }) {
  const [pw, setPw] = useState('')
  const [cp, setCp] = useState('')
  const [msg, setMsg] = useState(null)
  async function changePw(e) {
    e.preventDefault()
    try { await api.post('password', { cp, np: pw }); setPw(''); setCp(''); setMsg({ ok: 'Password changed' }) } catch (x) { setMsg({ err: x.message }) }
  }
  const sup = isSuper()
  // every other admin page, one tap away
  const links = [
    !sup && ['/admin/cards', F.FaIdCard, 'My cards', 'Edit your card details'],
    sup && ['/admin/blog', F.FaNewspaper, 'Blog', 'Posts that bring visitors from Google'],
    ['/admin/reviews', F.FaStar, 'Reviews', sup ? 'Hide or delete reviews' : 'Show or hide reviews on your cards'],
    sup && ['/admin/team', F.FaUsersGear, 'Team', 'Add or block Admin logins'],
    sup && ['/admin/seo', F.FaMagnifyingGlassChart, 'SEO (Google)', 'Titles, Search Console, Analytics, FAQ'],
    sup && ['/admin/payments', F.FaIndianRupeeSign, 'Payments', 'UPI / Razorpay and who paid'],
    ['/admin/invoices', F.FaFileInvoice, 'Invoices', sup ? 'Open, print or email invoices' : 'Invoices of your payments'],
    sup && ['/admin/activity', F.FaClockRotateLeft, 'Activity log', 'Every request, change and login'],
    sup && ['/admin/claude', F.FaRobot, 'Claude Help', 'Ask Claude to fix or build something'],
  ].filter(Boolean)
  return <div className="st">
    <section className="st-me">
      <span className="st-av">{(me.name || me.email || '?')[0].toUpperCase()}</span>
      <span className="st-who"><b>{me.name || 'You'}</b><small>{me.email}</small><span className={`tag ${sup ? 't-approved' : 't-pending'}`}>{sup ? 'Super Admin' : 'Admin'}</span></span>
      <span className="st-me-acts">
        <a className="btn sm light" href={APP.base}><F.FaGlobe /> Website</a>
        <button type="button" className="btn sm ghost" onClick={logout}><F.FaRightFromBracket /> Logout</button>
      </span>
    </section>

    {sup && <section className="panel st-form">
      <h3><F.FaLink /> "Create My Card" form link</h3>
      <p className="st-txt">Send this to a new customer. What they fill in comes to Cards as a New request.</p>
      <div className="st-link"><input readOnly value={createLink()} onFocus={e => e.target.select()} aria-label="Form link" /><CopyBtn text={createLink()} /></div>
      <a className="btn sm st-wa" target="_blank" rel="noopener" href={waUrl('', MSG.formInvite(createLink()))}><F.FaWhatsapp /> Share on WhatsApp</a>
    </section>}

    {sup && <PaySettings />}
    {sup && <InvoiceSettings />}

    <section className="panel">
      <h3><F.FaTableCellsLarge /> Pages</h3>
      <div className="st-links">
        {links.map(([to, I, t, sub]) => <Link key={to} to={to} className="st-row"><i><I /></i><span><b>{t}</b><small>{sub}</small></span><F.FaChevronRight className="st-go" /></Link>)}
        {sup && <a href={apiUrl('csv')} className="st-row"><i><F.FaFileCsv /></i><span><b>Download cards (CSV)</b><small>All cards with contact details</small></span><F.FaDownload className="st-go" /></a>}
      </div>
    </section>

    <div className="st-two">
      <form className="panel" onSubmit={changePw}>
        <h3><F.FaKey /> Change password</h3>
        <label className="f"><span>Current password</span><input type="password" autoComplete="current-password" required value={cp} onChange={e => setCp(e.target.value)} /></label>
        <label className="f"><span>New password (8+ characters)</span><input type="password" autoComplete="new-password" required minLength={8} value={pw} onChange={e => setPw(e.target.value)} /></label>
        {msg && <div className={`alert ${msg.ok ? 'ok' : 'err'}`}>{msg.ok || msg.err}</div>}
        <button className="btn sm">Update password</button>
      </form>
      <section className="panel">
        <h3><F.FaMobileScreen /> Admin app</h3>
        <p className="st-txt">Put the admin panel on your phone or laptop. It opens like an app and shows a number on its icon when something new comes in.</p>
        <InstallButton className="btn sm" />
      </section>
    </div>
  </div>
}

// ---------- printable card + QR ----------
function Print() {
  const { id } = useParams()
  const [card, setCard] = useState(null)
  const [qr, setQr] = useState('')
  const [busy, setBusy] = useState('')
  const front = useRef(), back = useRef()
  const [err, setErr] = useState('')
  useEffect(() => { api.get('get', { id }).then(d => setCard({ ...emptyCard(d.card.theme), ...d.card })).catch(e => setErr(e.message)) }, [id])
  async function save(side) {
    setBusy(side)
    try { await downloadCard((side === 'front' ? front : back).current.firstChild, `${card.slug}-card-${side}.png`) } finally { setBusy('') }
  }
  if (!card) return err ? <Failed msg={err} /> : <div className="spinner" />
  return (
    <div className="print-page">
      <p className="no-print"><Link to={`/admin/edit/${id}`}>&larr; Back to edit</Link></p>
      <h2 className="no-print">Printed card - {card.business || card.name}</h2>
      <p className="hint no-print">The design is made from the card's details and colours. Download both sides and send them to the printer
        (85.6 × 54 mm PVC card), or print at 100% scale. The back is the same {APP.siteName} logo for every card.</p>
      <div className="print-sides">
        <figure><div ref={front} className="print-card"><NfcCard card={card} url={card.url} /></div>
          <figcaption className="no-print"><b>Front</b><button className="btn sm" disabled={!!busy} onClick={() => save('front')}><F.FaDownload /> {busy === 'front' ? 'Preparing...' : 'Download front'}</button></figcaption></figure>
        <figure><div ref={back} className="print-card"><NfcBack /></div>
          <figcaption className="no-print"><b>Back</b><button className="btn sm" disabled={!!busy} onClick={() => save('back')}><F.FaDownload /> {busy === 'back' ? 'Preparing...' : 'Download back'}</button></figcaption></figure>
      </div>
      <div className="box no-print print-info" style={themeVars(card)}>
        <Qr text={card.url} size={140} onData={setQr} />
        <div>
          <b>Card link (write this to the NFC chip)</b>
          <code>{card.url}</code>
          <div className="up-btns">
            <button className="btn sm" onClick={() => window.print()}><F.FaPrint /> Print both sides</button>
            {qr && <a className="btn sm light" href={qr} download={`${card.slug}-qr.png`}><F.FaQrcode /> Download QR</a>}
            <CopyBtn text={card.url} label="Copy link" />
          </div>
        </div>
      </div>
    </div>
  )
}
