import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import * as F from 'react-icons/fa6'
import { APP, api } from '../api'
import Qr from '../components/Qr'
import SiteHeader from '../components/SiteHeader'
import SiteFooter from '../components/SiteFooter'
import WhatsAppFab from '../components/WhatsAppFab'
import './landing.css'
import { waUrl } from '../messages'

// what the price covers: only what the website already offers
const GETS = [
  [F.FaIdCard, 'Printed PVC card with NFC chip + QR code', 'Tap or scan on any phone'],
  [F.FaMobileScreen, 'Your digital visiting card', 'On your own link, ready to share on WhatsApp'],
  [F.FaPhone, 'Call, WhatsApp, location and services', 'Buttons your customers use in one tap'],
  [F.FaPenToSquare, 'Changes to your details', 'Message us on WhatsApp to update them'],
]
const rupee = n => '₹' + Number(n).toLocaleString('en-IN')
const isPhone = () => /Android|iPhone|iPad/i.test(navigator.userAgent)

// Razorpay's checkout script, loaded only when someone pays online
const loadRzp = () => window.Razorpay ? Promise.resolve() : new Promise((ok, no) => {
  const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.onload = ok; s.onerror = () => no(new Error('Could not load the payment window. Check your internet and try again.'))
  document.head.appendChild(s)
})

export default function Pay() {
  const [cfg, setCfg] = useState(null)
  const [f, setF] = useState({ email: '', utr: '' })
  const [how, setHow] = useState('') // 'bank' or 'upi' when both are set up
  const [copied, setCopied] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(null) // 'paid' (online) or 'bank' / 'upi' (waiting for our check)
  useEffect(() => { document.title = APP.titles?.pay || `Payment - ${APP.siteName}` }, [])
  useEffect(() => { api.get('payInfo').then(setCfg).catch(e => setCfg({ error: e.message })) }, [])
  const set = k => e => setF(v => ({ ...v, [k]: e.target.value }))
  const mode = how || (cfg?.bank ? 'bank' : cfg?.upi ? 'upi' : '')

  // the email is all we need to know who paid
  const badEmail = () => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(f.email.trim()) ? '' : 'Please enter your email address.'
  const wa = text => waUrl(cfg?.whatsapp || APP.whatsapp, text)
  const helpMsg = `Hi ${APP.siteName}, I want to pay ${rupee(cfg?.price || 899)} for my NFC visiting card.${f.email ? `\nEmail: ${f.email}` : ''}`

  async function payOnline() {
    const bad = badEmail(); if (bad) return setErr(bad)
    setErr(''); setBusy(true)
    try {
      const o = await api.post('payOrder', { email: f.email })
      await loadRzp()
      const rzp = new window.Razorpay({
        key: o.key, order_id: o.order, amount: o.amount, currency: 'INR', name: o.name, description: 'NFC visiting card',
        prefill: { email: f.email.trim() }, theme: { color: '#a57d18' },
        handler: r => api.post('payVerify', r).then(() => setDone('paid')).catch(x => setErr(x.message)),
        modal: { ondismiss: () => setBusy(false) },
      })
      rzp.on('payment.failed', r => setErr(r.error?.description || 'Payment failed. No money was taken - please try again.'))
      rzp.open()
    } catch (x) { setErr(x.message); setBusy(false) }
  }

  async function sent(e) {
    e.preventDefault()
    const bad = badEmail(); if (bad) return setErr(bad)
    if (f.utr.replace(/[^a-z0-9]/gi, '').length < 6) return setErr('Please enter the reference number (UTR) from your bank or UPI app.')
    setErr(''); setBusy(true)
    try { await api.post('payUpi', { email: f.email, utr: f.utr, method: mode }); setDone(mode) } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  const copy = (t, k) => navigator.clipboard?.writeText(t).then(() => { setCopied(k); setTimeout(() => setCopied(''), 1500) })
  // "A/c No.: 123" lines -> label + value, so each value can be copied
  const bankLines = (cfg?.bank || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => { const m = l.match(/^([^:]{2,30}):\s*(.+)$/); return m ? [m[1], m[2]] : ['', l] })
  const upiLink = cfg?.upi ? `upi://pay?${new URLSearchParams({ pa: cfg.upi, pn: cfg.payee, am: String(cfg.price), cu: 'INR', tn: 'NFC visiting card' })}` : ''

  return (
    <div className="site lp start pay">
      <SiteHeader />
      <main className="wrap pay-in">
        <header className="pay-head">
          <span className="kicker">Payment</span>
          <h1 className="sf-title">Pay for your NFC Visiting Card</h1>
          <p className="sf-lead">Two simple steps: send the money, then tell us your email and the reference number.</p>
        </header>

        {!cfg ? <div className="spinner" />
          : cfg.error ? <div className="alert err">{cfg.error}</div>
          : done ? <div className="auth auth-page sf-done anim-up">
            <span className="sf-ok"><F.FaCircleCheck /></span>
            <h2>{done === 'paid' ? 'Payment received - thank you!' : 'Thank you! We are checking your payment'}</h2>
            <p>{done === 'paid' ? <>We got your payment of <b>{rupee(cfg.price)}</b>. We will write to <b>{f.email}</b> about your card.</>
              : <>We will check reference <b>{f.utr}</b> and write to <b>{f.email}</b> soon.</>}</p>
            <a className="btn full big st-wa" href={wa(`Hi ${APP.siteName}, I have paid ${rupee(cfg.price)} for my NFC visiting card.\nEmail: ${f.email}${f.utr ? `\nReference: ${f.utr}` : ''}`)} target="_blank" rel="noopener"><F.FaWhatsapp /> Message us on WhatsApp</a>
            <Link className="btn full light" to="/create-my-card">Send your card details</Link>
          </div>

          : <div className="pay-grid">
            <section className="pay-plan">
              <span className="pay-tag">NFC Visiting Card</span>
              {cfg.offer && <div className="pay-offer"><span>{cfg.offer.emoji}</span><span><b>{cfg.offer.name} offer: {cfg.offer.pct}% off</b><small>Only till {cfg.offer.till}</small></span></div>}
              <div className="pay-price">{cfg.offer && <s>{rupee(cfg.mrp)}</s>}<b>{rupee(cfg.price)}</b>{cfg.offer && <em>You save {rupee(cfg.mrp - cfg.price)}</em>}</div>
              <ul className="pay-gets">
                {GETS.map(([I, t, d]) => <li key={t}><span className="start-ic"><I /></span><span><b>{t}</b><small>{d}</small></span></li>)}
              </ul>
              <p className="pay-note"><F.FaCircleInfo /> Not sent your details yet? <Link to="/create-my-card">Fill the Create My Card form</Link> - it takes about 1 minute.</p>
            </section>

            <section className="auth auth-page sf pay-box">
              {!cfg.online && !mode ? <>
                <h2 className="sf-ftitle pay-h">Pay {rupee(cfg.price)}</h2>
                <p className="hint">Message us on WhatsApp - we will share the payment details.</p>
                <a className="btn big full st-wa" href={wa(helpMsg)} target="_blank" rel="noopener"><F.FaWhatsapp /> Pay via WhatsApp</a>
              </> : <>
                <h2 className="sf-ftitle pay-h"><span className="pay-step">1</span> Send {rupee(cfg.price)}</h2>
                {cfg.bank && cfg.upi && <div className="pay-tabs">
                  <button type="button" className={mode === 'bank' ? 'on' : ''} onClick={() => setHow('bank')}><F.FaBuildingColumns /> Bank account</button>
                  <button type="button" className={mode === 'upi' ? 'on' : ''} onClick={() => setHow('upi')}><F.FaQrcode /> UPI</button>
                </div>}
                {mode === 'bank' && <div className="pay-bank-box">
                  {bankLines.map(([k, v], i) => <div key={i} className="pay-bank-row">
                    {k && <span>{k}</span>}<b>{v}</b>
                    <button type="button" onClick={() => copy(v, i)} aria-label={`Copy ${k || 'detail'}`}>{copied === i ? <F.FaCheck /> : <F.FaCopy />}</button>
                  </div>)}
                  <small className="pay-bank-sub">From any bank app (IMPS / NEFT) or "Pay to bank account" in a UPI app.</small>
                </div>}
                {mode === 'upi' && <div className="pay-qr">
                  <Qr text={upiLink} size={150} />
                  <div>
                    <b>Scan with any UPI app</b>
                    <small>UPI ID: <code>{cfg.upi}</code></small>
                    {isPhone() && <a className="btn sm" href={upiLink}><F.FaMobileScreenButton /> Open UPI app</a>}
                  </div>
                </div>}
                {cfg.online && <button type="button" className="btn full pay-online" disabled={busy} onClick={payOnline}><F.FaLock /> {busy ? 'Opening...' : `Or pay ${rupee(cfg.price)} online`}</button>}

                <form className="pay-done" onSubmit={sent} noValidate>
                  <h2 className="sf-ftitle pay-h"><span className="pay-step">2</span> Tell us you paid</h2>
                  <label className="f"><span>Your email</span><input type="email" inputMode="email" autoComplete="email" placeholder="you@gmail.com" value={f.email} onChange={set('email')} /></label>
                  {mode && <label className="f"><span>Reference number (UTR)</span><input maxLength={30} placeholder="From your bank / UPI app or SMS" value={f.utr} onChange={set('utr')} /></label>}
                  {mode && <button className="btn big full st-wa" disabled={busy}>{busy ? 'Sending...' : <><F.FaCircleCheck /> I have paid</>}</button>}
                </form>
              </>}

              {err && <div className="alert err">{err}</div>}
              <p className="sf-saved"><F.FaShieldHalved /><span>Need help? <a href={wa(helpMsg)} target="_blank" rel="noopener">WhatsApp us</a>. See our <a href={`${APP.base}refund-policy`}>refund policy</a>.</span></p>
            </section>
          </div>}
      </main>
      <SiteFooter />
      <WhatsAppFab />
    </div>
  )
}
