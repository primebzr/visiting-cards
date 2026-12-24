import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import * as F from 'react-icons/fa6'
import { APP, api, loadConfig } from '../api'
import Brand from '../components/Brand'
import './landing.css'

// Admin login (the only account on the site)
export default function Login() {
  const nav = useNavigate()
  const [f, setF] = useState({ login: '', password: '' })
  const [show, setShow] = useState(false)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { loadConfig().then(c => c.admin && nav('/admin', { replace: true })).catch(() => {}) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { document.title = `Admin login - ${APP.siteName}` }, [])

  async function go(e) {
    e.preventDefault()
    setErr(''); setBusy(true)
    try { await api.post('login', f); nav('/admin', { replace: true }) } catch (x) { setErr(x.message) }
    setBusy(false)
  }
  return (
    <div className="site lp">
      <header className="s-nav"><div className="wrap"><Brand /><Link className="btn sm light" to="/"><F.FaArrowLeft /> Home</Link></div></header>
      <main className="wrap login-in">
        <form className="auth auth-page" onSubmit={go}>
          <div className="auth-head">
            <img src="brand/logo-dark.webp" alt={APP.siteName} className="auth-logo" />
            <h1 className="auth-h1">Admin login</h1>
            <p>Manage cards, reviews and requests</p>
          </div>
          <label className="f"><span>Email</span><input required type="email" autoComplete="username" value={f.login} onChange={e => setF({ ...f, login: e.target.value })} /></label>
          <label className="f"><span>Password</span>
            <div className="pw-field">
              <input required type={show ? 'text' : 'password'} autoComplete="current-password" value={f.password} onChange={e => setF({ ...f, password: e.target.value })} />
              <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <F.FaEyeSlash /> : <F.FaEye />}</button>
            </div></label>
          {err && <div className="alert err">{err}</div>}
          <button className="btn full big" disabled={busy}>{busy ? 'Please wait...' : 'Login'}</button>
        </form>
      </main>
    </div>
  )
}
