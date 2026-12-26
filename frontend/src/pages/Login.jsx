import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import * as F from 'react-icons/fa6'
import { APP, api, loadConfig } from '../api'
import SiteHeader from '../components/SiteHeader'
import SiteFooter from '../components/SiteFooter'
import './landing.css'

// Account page (/account, /login, /signup): two tabs.
// "Login" = customers (Admin), the team and the Super Admin sign in;
// "Create account" = a customer makes their own login (they then see only their own cards).
export default function Login() {
  const nav = useNavigate()
  const loc = useLocation()
  const [tab, setTab] = useState(loc.pathname.startsWith('/signup') || loc.hash === '#create' ? 'create' : 'login')
  const [f, setF] = useState({ login: '', password: '' })
  const [s, setS] = useState({ name: '', email: '', password: '' })
  const [show, setShow] = useState(false)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  // ?next=/create-my-card: back to that page after login (only a path on this site)
  const next = (n => /^\/[a-z0-9/-]*$/i.test(n || '') && !n.startsWith('//') ? n : '/admin')(new URLSearchParams(loc.search).get('next'))
  useEffect(() => { loadConfig().then(c => c.admin && nav(next, { replace: true })).catch(() => {}) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { document.title = `${tab === 'login' ? 'Login' : 'Create account'} - ${APP.siteName}`; setErr('') }, [tab])

  async function go(e) {
    e.preventDefault()
    setErr(''); setBusy(true)
    try { await api.post('login', f); nav(next, { replace: true }) } catch (x) { setErr(x.message) }
    setBusy(false)
  }
  async function signup(e) {
    e.preventDefault()
    if (s.password.length < 8) return setErr('Password must be at least 8 characters.')
    setErr(''); setBusy(true)
    try { await api.post('signup', s); nav(next, { replace: true }) } catch (x) { setErr(x.message) }
    setBusy(false)
  }
  const tabBtn = (k, I, label) => <button type="button" role="tab" id={`tab-${k}`} aria-selected={tab === k} aria-controls={`panel-${k}`}
    className={tab === k ? 'on' : ''} onClick={() => setTab(k)}><I /> {label}</button>
  const pw = (value, onChange, auto) => <div className="pw-field">
    <input required minLength={auto === 'new-password' ? 8 : undefined} type={show ? 'text' : 'password'} autoComplete={auto} value={value} onChange={onChange} />
    <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <F.FaEyeSlash /> : <F.FaEye />}</button>
  </div>

  return (
    <div className="site lp acc">
      <SiteHeader />
      <main className="wrap acc-in">
        <div className="acc-box">
          <div className="acc-head">
            <img src="brand/logo-dark.webp" alt={APP.siteName} className="auth-logo" />
            <h1>Your account</h1>
            <p>{tab === 'login' ? 'Login to see your cards, reviews and enquiries' : 'Make your account in a few seconds - it is free'}</p>
          </div>
          <div className="acc-tabs" role="tablist" aria-label="Account">
            {tabBtn('login', F.FaRightToBracket, 'Login')}
            {tabBtn('create', F.FaUserPlus, 'Create account')}
          </div>

          {tab === 'login'
            ? <form id="panel-login" role="tabpanel" aria-labelledby="tab-login" className="auth auth-page acc-panel acc-login" onSubmit={go}>
              <label className="f"><span>Email</span><input required type="email" autoComplete="username" placeholder="you@example.com" value={f.login} onChange={e => setF({ ...f, login: e.target.value })} /></label>
              <label className="f"><span>Password</span>{pw(f.password, e => setF({ ...f, password: e.target.value }), 'current-password')}</label>
              {err && <div className="alert err">{err}</div>}
              <button className="btn full big" disabled={busy}>{busy ? 'Please wait...' : <><F.FaRightToBracket /> Login</>}</button>
              <p className="acc-note acc-swap">New here? <button type="button" className="acc-link" onClick={() => setTab('create')}>Create an account</button></p>
            </form>
            : <form id="panel-create" role="tabpanel" aria-labelledby="tab-create" className="auth auth-page acc-panel acc-login" onSubmit={signup}>
              <label className="f"><span>Your name</span><input required maxLength={80} autoComplete="name" placeholder="e.g. Rakesh Soni" value={s.name} onChange={e => setS({ ...s, name: e.target.value })} /></label>
              <label className="f"><span>Email</span><input required type="email" maxLength={120} autoComplete="email" placeholder="you@example.com" value={s.email} onChange={e => setS({ ...s, email: e.target.value })} /></label>
              <label className="f"><span>Password (at least 8 letters)</span>{pw(s.password, e => setS({ ...s, password: e.target.value }), 'new-password')}</label>
              {err && <div className="alert err">{err}</div>}
              <button className="btn full big" disabled={busy}>{busy ? 'Please wait...' : <><F.FaUserPlus /> Create account</>}</button>
              <p className="acc-note"><F.FaIdCard /><span>Next, fill <Link to="/create-my-card">Create My Card</Link>. Your card shows in your account once we approve it.</span></p>
            </form>}
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
