import { useEffect, useState } from 'react'
import * as F from 'react-icons/fa6'
import { APP, api } from '../api'
import Qr from '../components/Qr'
import './landing.css'
import { waUrl } from '../messages'

const rupee = n => '₹' + Number(n).toLocaleString('en-IN')
const isPhone = () => /Android|iPhone|iPad/i.test(navigator.userAgent)

// Razorpay's checkout script, loaded only when someone pays online
const loadRzp = () => window.Razorpay ? Promise.resolve() : new Promise((ok, no) => {
  const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.onload = ok; s.onerror = () => no(new Error('Could not load the payment window. Check your internet and try again.'))
  document.head.appendChild(s)
})

// /payment: a plain page with only what is needed to pay (no menu, footer or chat button).
// Opened after "Create My Card" with ?t=<request token>, so we know whose card it is and fill in their email.
export default function Pay() {
  const t = new URLSearchParams(location.search).get('t') || ''
  const [cfg, setCfg] = useState(null)
  const [f, setF] = useState({ email: '', utr: '' })
  const [how, setHow] = useState('') // 'bank' or 'upi' when both are set up
  const [copied, setCopied] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(null) // 'paid' (online) or 'bank' / 'upi' (waiting for our check)
  useEffect(() => { document.title = APP.titles?.pay || `Payment - ${APP.siteName}` }, [])
  useEffect(() => {
    api.get('payInfo', /^[a-f0-9]{32}$/.test(t) ? { t } : {}).then(c => {
      setCfg(c)
      if (c.who?.email) setF(v => ({ ...v, email: v.email || c.who.email }))
      if (c.who?.paid) setDone('paid')
    }).catch(e => setCfg({ error: e.message }))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const set = k => e => setF(v => ({ ...v, [k]: e.target.value }))
  const mode = how || (cfg?.upi ? 'upi' : cfg?.bank ? 'bank' : '')
  const who = cfg?.who

  const badEmail = () => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(f.email.trim()) ? '' : 'Please enter your email address.'
  const wa = text => waUrl(cfg?.whatsapp || APP.whatsapp, text)
  const helpMsg = `Hi ${APP.siteName}, I want to pay ${rupee(cfg?.price || 899)} for my visiting card.${who?.business ? `\nBusiness: ${who.business}` : ''}${f.email ? `\nEmail: ${f.email}` : ''}`

  async function payOnline() {
    const bad = badEmail(); if (bad) return setErr(bad)
    setErr(''); setBusy(true)
    try {
      const o = await api.post('payOrder', { email: f.email, t })
      await loadRzp()
      const rzp = new window.Razorpay({
        key: o.key, order_id: o.order, amount: o.amount, currency: 'INR', name: o.name, description: 'Visiting card',
        prefill: { email: f.email.trim(), name: who?.name || '' }, theme: { color: '#a57d18' },
        handler: r => api.post('payVerify', r).then(() => { setDone('paid'); scrollTo(0, 0) }).catch(x => setErr(x.message)),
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
    try { await api.post('payUpi', { email: f.email, utr: f.utr, method: mode, t }); setDone(mode); scrollTo(0, 0) } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  const copy = (txt, k) => navigator.clipboard?.writeText(txt).then(() => { setCopied(k); setTimeout(() => setCopied(''), 1500) })
  // "A/c No.: 123" lines -> label + value, so each value can be copied
  const bankLines = (cfg?.bank || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => { const m = l.match(/^([^:]{2,30}):\s*(.+)$/); return m ? [m[1], m[2]] : ['', l] })
  const upiLink = cfg?.upi ? `upi://pay?${new URLSearchParams({ pa: cfg.upi, pn: cfg.payee, am: String(cfg.price), cu: 'INR', tn: 'Visiting card' })}` : ''
  const canSelf = !!mode // UPI / bank details are set: the buyer pays and types the reference number

  return (
    <div className="site lp start solo pay2">
      <header className="pay2-top"><img src="brand/emblem-sm.png" width="30" height="30" alt="" /><span className="gold-text">{APP.siteName}</span><span className="pay2-lock"><F.FaLock /> Secure payment</span></header>
      <main className="pay2-in">
        {!cfg ? <div className="spinner" />
          : cfg.error ? <div className="alert err">{cfg.error}</div>

          : done ? <div className="pay2-card pay2-done anim-up">
            <span className="sf-ok"><F.FaCircleCheck /></span>
            <h1>{done === 'paid' ? 'Thank you! Payment received' : 'Thank you! We are checking your payment'}</h1>
            <p>{done === 'paid'
              ? <>We got your payment{who?.business ? <> for <b>{who.business}</b></> : ''}. We will make your digital visiting card ready and send its link to <b>{f.email || who?.email}</b>.</>
              : <>We will match reference <b>{f.utr}</b> in our bank and confirm on <b>{f.email}</b>, usually within a few hours. Then we make your card ready.</>}</p>
            <ol className="pay2-next">
              <li><F.FaCheck /> Details received</li>
              <li className={done === 'paid' ? '' : 'wait'}>{done === 'paid' ? <F.FaCheck /> : <F.FaClock />} Payment {done === 'paid' ? 'received' : 'being checked'}</li>
              <li className="wait"><F.FaClock /> Your card goes live - we send you the link</li>
            </ol>
            <a className="btn full light" href={wa(`Hi ${APP.siteName}, I have paid for my visiting card.${who?.business ? `\nBusiness: ${who.business}` : ''}\nEmail: ${f.email}${f.utr ? `\nReference: ${f.utr}` : ''}`)} target="_blank" rel="noopener"><F.FaWhatsapp /> Message us on WhatsApp</a>
          </div>

          : <>
            <section className="pay2-card pay2-sum">
              {who && <p className="pay2-ok"><F.FaCircleCheck /> Details received{who.business ? <> for <b>{who.business}</b></> : ''}</p>}
              <span className="pay2-k">Amount to pay</span>
              <div className="pay2-amt">{cfg.offer && <s>{rupee(cfg.mrp)}</s>}<b>{rupee(cfg.price)}</b></div>
              {cfg.offer && <small className="pay2-offer">{cfg.offer.emoji} {cfg.offer.name} offer: {cfg.offer.pct}% off, till {cfg.offer.till}</small>}
              <small className="pay2-for">Digital visiting card + NFC card</small>
            </section>

            <section className="pay2-card">
              {!cfg.online && !canSelf ? <>
                <h2 className="pay2-h">Pay {rupee(cfg.price)}</h2>
                <p className="hint">Message us on WhatsApp - we will share the payment details.</p>
                <a className="btn big full st-wa" href={wa(helpMsg)} target="_blank" rel="noopener"><F.FaWhatsapp /> Pay via WhatsApp</a>
              </> : <>
                {cfg.online && <>
                  <label className="f"><span>Your email</span><input type="email" inputMode="email" autoComplete="email" placeholder="you@gmail.com" value={f.email} onChange={set('email')} /></label>
                  <button type="button" className="btn big full" disabled={busy} onClick={payOnline}><F.FaLock /> {busy ? 'Opening...' : `Pay ${rupee(cfg.price)}`}</button>
                  <small className="pay2-sub">UPI, card, net banking or wallet</small>
                  {canSelf && <div className="pay2-or">or pay yourself</div>}
                </>}

                {canSelf && <>
                  {cfg.bank && cfg.upi && <div className="pay-tabs">
                    <button type="button" className={mode === 'upi' ? 'on' : ''} onClick={() => setHow('upi')}><F.FaQrcode /> UPI</button>
                    <button type="button" className={mode === 'bank' ? 'on' : ''} onClick={() => setHow('bank')}><F.FaBuildingColumns /> Bank account</button>
                  </div>}
                  {mode === 'upi' && <div className="pay-qr">
                    <Qr text={upiLink} size={150} />
                    <div>
                      <b>Scan with any UPI app</b>
                      <small>UPI ID: <code>{cfg.upi}</code> <button type="button" className="pay2-copy" onClick={() => copy(cfg.upi, 'upi')} aria-label="Copy UPI ID">{copied === 'upi' ? <F.FaCheck /> : <F.FaCopy />}</button></small>
                      {isPhone() && <a className="btn sm" href={upiLink}><F.FaMobileScreenButton /> Open UPI app</a>}
                    </div>
                  </div>}
                  {mode === 'bank' && <div className="pay-bank-box">
                    {bankLines.map(([k, v], i) => <div key={i} className="pay-bank-row">
                      {k && <span>{k}</span>}<b>{v}</b>
                      <button type="button" onClick={() => copy(v, i)} aria-label={`Copy ${k || 'detail'}`}>{copied === i ? <F.FaCheck /> : <F.FaCopy />}</button>
                    </div>)}
                  </div>}
                  <form className="pay-done" onSubmit={sent} noValidate>
                    <p className="pay2-step">After paying, tell us:</p>
                    {!cfg.online && <label className="f"><span>Your email</span><input type="email" inputMode="email" autoComplete="email" placeholder="you@gmail.com" value={f.email} onChange={set('email')} /></label>}
                    <label className="f"><span>Reference number (UTR)</span><input maxLength={30} placeholder="12-digit number from your UPI / bank app" value={f.utr} onChange={set('utr')} /></label>
                    <button className={`btn full ${cfg.online ? 'light' : 'big'}`} disabled={busy}>{busy ? 'Sending...' : <><F.FaCircleCheck /> I have paid</>}</button>
                  </form>
                </>}
              </>}
              {err && <div className="alert err">{err}</div>}
            </section>
            <p className="pay2-help">Need help? <a href={wa(helpMsg)} target="_blank" rel="noopener">WhatsApp us</a> · <a href={`${APP.base}refund-policy`}>Refund policy</a></p>
          </>}
      </main>
    </div>
  )
}
