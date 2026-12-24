import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import * as F from 'react-icons/fa6'
import { APP, api, cardFormData } from '../api'
import { emptyCard } from '../themes'
import { businessOf } from '../businesses'
import { cardFromDraft, clearDraft, loadDraft, useCardDraft } from '../draft'
import CardForm from '../components/CardForm'
import CardPreview from '../components/CardPreview'
import Brand from '../components/Brand'
import WhatsAppFab from '../components/WhatsAppFab'
import './landing.css'
import { MSG } from '../messages'

// the form in small steps: one or two sections of the card form at a time
const STEPS = [[F.FaUser, 'You', ['basic']], [F.FaAddressBook, 'Contact', ['contact']], [F.FaImage, 'Photo', ['media']],
  [F.FaBriefcase, 'Services', ['offer']], [F.FaShareNodes, 'Finish', ['promo', 'social']]]

// Opened by the business owner from the private link admin sent: fill in your details, then admin approves the card
export default function OwnerFill() {
  const { token } = useParams()
  const [s, setS] = useState({ loading: true })
  const [card, setCard] = useState(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [step, setStep] = useState(0)
  const [dirty, setDirty] = useState(false) // changed since it was loaded: kept as a draft until submitted
  const key = 'fill:' + token
  useCardDraft(key, card, dirty)

  useEffect(() => {
    api.get('inviteGet', { t: token })
      .then(async d => {
        const saved = !d.live && loadDraft(key)
        setCard({ ...emptyCard(d.card.theme), ...d.card, ...(saved ? await cardFromDraft(saved) : {}) })
        setS({ live: d.live, url: d.card.url, status: d.card.status, restored: !!saved })
      })
      .catch(e => setS({ error: e.message }))
  }, [token]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { document.title = `Your digital card - ${APP.siteName}` }, [])

  function go(i) { setErr(''); setStep(i); scrollTo(0, 0) }
  async function submit(e) {
    e.preventDefault()
    if (step < STEPS.length - 1) return go(step + 1)
    if (!card.name.trim() || !card.phone.trim()) return setErr('Please fill your name and mobile number.')
    setBusy(true); setErr('')
    try { await api.post('inviteSave', await cardFormData(card, { t: token })); clearDraft(key); setDirty(false); setS({ ...s, sent: true, restored: false }); scrollTo(0, 0) } catch (x) { setErr(x.message) }
    setBusy(false)
  }

  const head = <header className="s-nav"><div className="wrap"><Brand /></div></header>
  if (s.loading) return <div className="center-screen"><div className="spinner" /></div>
  if (s.error) return <div className="site lp">{head}<div className="wrap of-msg"><F.FaLinkSlash /><h2>Link not valid</h2><p>{s.error} Please ask us for a new link on WhatsApp.</p></div><WhatsAppFab /></div>
  if (s.live) return <div className="site lp">{head}<div className="wrap of-msg"><F.FaCircleCheck /><h2>Your card is live!</h2>
    <p>To change something, message us on WhatsApp.</p><a className="btn" href={s.url}><F.FaIdCard /> Open my card</a></div><WhatsAppFab /></div>
  if (s.sent) return <div className="site lp">{head}<div className="wrap of-msg"><F.FaCircleCheck /><h2>Thank you! Details received.</h2>
    <p>Our team will check your card and make it live soon. You can open this link again to change anything until then.</p>
    <button className="btn light" onClick={() => setS({ ...s, sent: false })}><F.FaPen /> Edit my details</button></div><WhatsAppFab /></div>

  const biz = businessOf(card.businessType)
  return (
    <div className="site lp">
      {head}
      <form className="wrap editor of" onSubmit={submit}>
        <div>
          <span className="kicker">Your digital visiting card</span>
          <h1 className="s-title left">Fill in your details</h1>
          <p className="hint">{biz ? <><b>{biz.label}</b> · </> : null}The design is ready - just add your photo, contact details and {card.offerType === 'products' ? 'products' : 'services'}. The preview updates as you type. Anything you leave empty is not shown.</p>
          {s.restored && <div className="alert ok">We kept the details you filled in earlier - check them and tap Submit.</div>}
          {s.status === 'pending' && <div className="alert ok">You already sent your details - you can still change them until your card is approved.</div>}
          <ol className="sf-steps">
            {STEPS.map(([I, t], i) => <li key={t} className={i === step ? 'on' : i < step ? 'done' : ''}>
              <button type="button" onClick={() => go(i)} aria-label={`Step ${i + 1}: ${t}`}>{i < step ? <F.FaCheck /> : <I />}</button><span>{t}</span>
            </li>)}
          </ol>
          <div className="sf-body" key={step}><CardForm card={card} onChange={c => { setCard(c); setDirty(true) }} owner sections={STEPS[step][2]} /></div>
          {err && <div className="alert err">{err}</div>}
          <div className="sf-nav">
            {step > 0 && <button type="button" className="btn light" onClick={() => go(step - 1)}><F.FaArrowLeft /> Back</button>}
            <button className="btn big" disabled={busy}>{busy ? 'Sending...' : step < STEPS.length - 1 ? <>Next <F.FaArrowRight /></> : <>Submit my details <F.FaPaperPlane /></>}</button>
          </div>
          <p className="sf-saved"><F.FaFloppyDisk /> What you fill in is saved on this phone until you submit it.</p>
        </div>
        <aside className="preview"><CardPreview card={card} url={s.url} /></aside>
      </form>
      <WhatsAppFab text={MSG.fillHelp()} />
    </div>
  )
}
