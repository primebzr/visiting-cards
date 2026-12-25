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
  const [f, setF] = useState({ name: '', phone: '', business: '', utr: '', bref: '' })
  const [copied, setCopied] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(null) // 'paid' (online) or 'upi' (waiting for our check)
  useEffect(() => { document.title = APP.titles?.pay || `Payment - ${APP.siteName}` }, [])
  useEffect(() => { api.get('payInfo').then(setCfg).catch(e => setCfg({ error: e.message })) }, [])
  const set = k => e => setF(v => ({ ...v, [k]: e.target.value }))

  const who = () => {
    if (!f.name.trim()) return 'Please enter your name.'
    if (f.phone.replace(/\D/g, '').length < 10) return 'Please enter a valid mobile number.'
    return ''
  }
  const wa = text => waUrl(cfg?.whatsapp || APP.whatsapp, text)
  const helpMsg = `Hi ${APP.siteName}, I want to pay ${rupee(cfg?.price || 899)} for my NFC visiting card.${f.name ? `\nName: ${f.name}` : ''}${f.phone ? `\nMobile: ${f.phone}` : ''}`

  async function payOnline() {
    const bad = who(); if (bad) return setErr(bad)
    setErr(''); setBusy(true)
    try {
      const o = await api.post('payOrder', f)
      await loadRzp()
      const rzp = new window.Razorpay({
        key: o.key, order_id: o.order, amount: o.amount, currency: 'INR', name: o.name, description: 'NFC visiting card',
        prefill: { name: f.name, contact: f.phone.replace(/\D/g, '').slice(-10) }, theme: { color: '#a57d18' },
        handler: r => api.post('payVerify', r).then(() => setDone('paid')).catch(x => setErr(x.message)),
        modal: { ondismiss: () => setBusy(false) },
      })
      rzp.on('payment.failed', r => setErr(r.error?.description || 'Payment failed. No money was taken - please try again.'))
      rzp.open()
    } catch (x) { setErr(x.message); setBusy(false) }
  }

  async function sentUpi(e) {
    e.preventDefault()
    const bad = who(); if (bad) return setErr(bad)
    if (f.utr.replace(/[^a-z0-9]/gi, '').length < 8) return setErr('Please enter the UPI transaction ID (UTR / reference number) shown in your UPI app after paying.')
    setErr(''); setBusy(true)
    try { await api.post('payUpi', f); setDone('upi') } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }

  async function sentBank(e) {
    e.preventDefault()
    const bad = who(); if (bad) return setErr(bad)
    if (f.bref.replace(/[^a-z0-9]/gi, '').length < 6) return setErr('Please enter the transaction / reference number (UTR) from your bank app after paying.')
    setErr(''); setBusy(true)
    try { await api.post('payUpi', { ...f, utr: f.bref, method: 'bank' }); setF(v => ({ ...v, utr: v.bref })); setDone('bank') } catch (x) { setErr(x.message) } finally { setBusy(false) }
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
          <p className="sf-lead">Pay by {cfg?.bank && !cfg?.upi ? 'bank transfer (NEFT / IMPS / UPI to account)' : 'UPI (Google Pay, PhonePe, Paytm, BHIM)'}{cfg?.online ? ' or online' : ''} - and get help on WhatsApp at any step.</p>
        </header>

        {!cfg ? <div className="spinner" />
          : cfg.error ? <div className="alert err">{cfg.error}</div>
          : done ? <div className="auth auth-page sf-done anim-up">
            <span className="sf-ok"><F.FaCircleCheck /></span>
            <h2>{done === 'paid' ? 'Payment received - thank you!' : 'Thank you! We are checking your payment'}</h2>
            <p>{done === 'paid' ? <>We got your payment of <b>{rupee(cfg.price)}</b>. Our team will contact you on <b>{f.phone}</b> about your card.</>
              : <>We will check {done === 'bank' ? 'bank transfer' : 'UPI transaction'} <b>{f.utr}</b> and contact you on <b>{f.phone}</b> soon.</>}</p>
            <a className="btn full big st-wa" href={wa(`Hi ${APP.siteName}, I have paid ${rupee(cfg.price)} for my NFC visiting card.\nName: ${f.name}\nMobile: ${f.phone}${f.utr ? `\n${done === 'bank' ? 'Bank' : 'UPI'} ref: ${f.utr}` : ''}`)} target="_blank" rel="noopener"><F.FaWhatsapp /> Message us on WhatsApp</a>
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
              <h2 className="sf-ftitle pay-h">1. Your details</h2>
              <label className="f"><span>Your name *</span><input autoComplete="name" maxLength={80} placeholder="e.g. Rakesh Soni" value={f.name} onChange={set('name')} /></label>
              <div className="sf-row">
                <label className="f"><span>Mobile number *</span><input type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" value={f.phone} onChange={set('phone')} /></label>
                <label className="f"><span>Business name</span><input maxLength={120} placeholder="Your shop or company" value={f.business} onChange={set('business')} /></label>
              </div>

              <h2 className="sf-ftitle pay-h">2. Pay {rupee(cfg.price)}</h2>
              {cfg.online && <button type="button" className="btn big full" disabled={busy} onClick={payOnline}>
                <F.FaLock /> {busy ? 'Opening payment...' : `Pay ${rupee(cfg.price)} online`} <small className="pay-sm">UPI · Card · Net banking</small></button>}

              {cfg.upi && <form className="pay-upi" onSubmit={sentUpi} noValidate>
                {cfg.online && <div className="pay-or"><span>or pay by UPI</span></div>}
                <div className="pay-qr">
                  <Qr text={upiLink} size={168} />
                  <div>
                    <b>Scan with any UPI app</b>
                    <small>Google Pay · PhonePe · Paytm · BHIM</small>
                    <small>UPI ID: <code>{cfg.upi}</code></small>
                    <small>Name: {cfg.payee}</small>
                    {isPhone() && <a className="btn sm" href={upiLink}><F.FaMobileScreenButton /> Open UPI app</a>}
                  </div>
                </div>
                <label className="f"><span>After paying: UPI transaction ID (UTR) *</span><input maxLength={30} placeholder="12 digit number from your UPI app" value={f.utr} onChange={set('utr')} /></label>
                <button className="btn big full st-wa" disabled={busy}>{busy ? 'Sending...' : <><F.FaCircleCheck /> I have paid</>}</button>
              </form>}

              {cfg.bank && <form className="pay-bank" onSubmit={sentBank} noValidate>
                {(cfg.online || cfg.upi) && <div className="pay-or"><span>or pay by bank transfer</span></div>}
                <div className="pay-bank-box">
                  <b className="pay-bank-h"><F.FaBuildingColumns /> Send {rupee(cfg.price)} to this bank account</b>
                  <small className="pay-bank-sub">NEFT · IMPS · RTGS, or "Pay to bank account" in any UPI app</small>
                  {bankLines.map(([k, v], i) => <div key={i} className="pay-bank-row">
                    {k && <span>{k}</span>}<b>{v}</b>
                    <button type="button" onClick={() => copy(v, i)} aria-label={`Copy ${k || 'detail'}`}>{copied === i ? <F.FaCheck /> : <F.FaCopy />}</button>
                  </div>)}
                </div>
                <label className="f"><span>After paying: transaction / reference number (UTR) *</span><input maxLength={30} placeholder="From your bank app or SMS" value={f.bref} onChange={set('bref')} /></label>
                <button className="btn big full st-wa" disabled={busy}>{busy ? 'Sending...' : <><F.FaCircleCheck /> I have paid</>}</button>
              </form>}

              {!cfg.online && !cfg.upi && !cfg.bank && <>
                <p className="hint">Message us on WhatsApp - we will share the UPI details to pay {rupee(cfg.price)}.</p>
                <a className="btn big full st-wa" href={wa(helpMsg)} target="_blank" rel="noopener"><F.FaWhatsapp /> Pay via WhatsApp</a>
              </>}

              {err && <div className="alert err">{err}</div>}
              <p className="sf-saved"><F.FaShieldHalved /><span>{cfg.online ? 'Online payments are handled by Razorpay. We never see your card or bank details. ' : ''}Need help? <a href={wa(helpMsg)} target="_blank" rel="noopener">WhatsApp us</a>. See our <a href={`${APP.base}refund-policy`}>refund policy</a>.</span></p>
            </section>
          </div>}
      </main>
      <SiteFooter />
      <WhatsAppFab />
    </div>
  )
}
