import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import * as F from 'react-icons/fa6'
import { APP, api, loadConfig } from '../api'
import SiteHeader from '../components/SiteHeader'
import SiteFooter from '../components/SiteFooter'
import { CardForm } from './Start'
import './landing.css'

// Account page (/account and /login): two tabs.
// "Create account" = the Create My Card form (customers send their details, our team sets up the card);
// "Login" = sign in for the Super Admin and the Admin.
export default function Login() {
  const nav = useNavigate()
  const loc = useLocation()
  const [tab, setTab] = useState(loc.pathname.startsWith('/login') || loc.hash === '#login' ? 'login' : 'create')
  const [f, setF] = useState({ login: '', password: '' })
  const [show, setShow] = useState(false)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { loadConfig().then(c => c.admin && nav('/admin', { replace: true })).catch(() => {}) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { document.title = `${tab === 'login' ? 'Login' : 'Create account'} - ${APP.siteName}` }, [tab])

  async function go(e) {
    e.preventDefault()
    setErr(''); setBusy(true)
    try { await api.post('login', f); nav('/admin', { replace: true }) } catch (x) { setErr(x.message) }
    setBusy(false)
  }
  const tabBtn = (k, I, label) => <button type="button" role="tab" id={`tab-${k}`} aria-selected={tab === k} aria-controls={`panel-${k}`}
    className={tab === k ? 'on' : ''} onClick={() => setTab(k)}><I /> {label}</button>

  return (
    <div className="site lp acc">
      <SiteHeader />
      <main className="wrap acc-in">
        <div className="acc-box">
          <div className="acc-head">
            <img src="brand/logo-dark.webp" alt={APP.siteName} className="auth-logo" />
            <h1>Your account</h1>
            <p>{tab === 'login' ? 'Super Admin and Admin login' : 'New here? Send your details and we set up your card'}</p>
          </div>
          <div className="acc-tabs" role="tablist" aria-label="Account">
            {tabBtn('create', F.FaUserPlus, 'Create account')}
            {tabBtn('login', F.FaRightToBracket, 'Login')}
          </div>

          {tab === 'create'
            ? <div id="panel-create" role="tabpanel" aria-labelledby="tab-create" className="acc-panel"><CardForm title={null} /></div>
            : <form id="panel-login" role="tabpanel" aria-labelledby="tab-login" className="auth auth-page acc-panel acc-login" onSubmit={go}>
              <label className="f"><span>Email</span><input required type="email" autoComplete="username" placeholder="you@example.com" value={f.login} onChange={e => setF({ ...f, login: e.target.value })} /></label>
              <label className="f"><span>Password</span>
                <div className="pw-field">
                  <input required type={show ? 'text' : 'password'} autoComplete="current-password" value={f.password} onChange={e => setF({ ...f, password: e.target.value })} />
                  <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <F.FaEyeSlash /> : <F.FaEye />}</button>
                </div></label>
              {err && <div className="alert err">{err}</div>}
              <button className="btn full big" disabled={busy}>{busy ? 'Please wait...' : <><F.FaRightToBracket /> Login</>}</button>
              <p className="acc-note"><F.FaShieldHalved /> For our team only: the Super Admin and the Admin both log in here.</p>
            </form>}
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
