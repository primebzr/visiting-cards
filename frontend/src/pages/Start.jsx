import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import * as F from 'react-icons/fa6'
import { APP, api, cardFormData, loadConfig, shrink } from '../api'
import { businessOf, cardForBusiness } from '../businesses'
import { emptyCard } from '../themes'
import NfcCard from '../components/NfcCard'
import BizSelect from '../components/BizSelect'
import { dataToFile, fileToData, useDraft } from '../draft'
import './landing.css'
import { MSG, waUrl } from '../messages'

const STEPS = [
  [F.FaPenToSquare, 'Fill in your details', 'Takes about 1 minute'],
  [F.FaHeadset, 'We design your card', 'Design, buttons and photos of your services'],
  [F.FaCircleCheck, 'Your card goes live', 'On your own link, ready to share'],
  [F.FaIdCard, 'Get your NFC card', 'Tap it on any phone to share your card'],
]
// t = private token of the request saved on our server; _photo / _logo = picked images as data URLs (so they stay in the draft),
// _photoUp / _logoUp = the image last uploaded (not sent again)
const EMPTY = { step: 0, t: '', account: '', sameAcct: true, name: '', title: '', business: '', businessType: '', askType: '', phone: '', whatsapp: '', email: '', website: '', address: '', mapUrl: '',
  about: '', items: '', instagram: '', facebook: '', youtube: '', askNote: '', _photo: '', _logo: '', _photoUp: '', _logoUp: '' }
// the details the owner typed (what autosave watches)
// the demo card shows our own number until they type theirs (APP.whatsapp = 91XXXXXXXXXX)
const DEMO_PHONE = (w => w.length === 12 ? `+${w.slice(0, 2)} ${w.slice(2, 7)} ${w.slice(7)}` : '+91 98765 43210')(String(APP.whatsapp || '').replace(/\D/g, ''))
const typed = ({ t, step, _photoUp, _logoUp, ...v }) => JSON.stringify(v) // eslint-disable-line no-unused-vars

// "Create My Card": the owner sends everything we need for the card, step by step; admin picks the design, adds item photos and approves.
// Saved on our server as they go (admin sees even a half-filled form) and kept as a draft on the phone until it is sent.
// the form itself, in tabs (Account, Basic details, More). `full` = the share page: no jump to WhatsApp after sending
export function CardForm({ title = 'Create My Card', aside = null, full = false }) {
  const [f, setF, clearDraft] = useDraft('create-card', EMPTY)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(null)
  // two tabs: the 5 needed details, and the optional ones
  // three tabs: account (new / have an account), the needed details, the optional ones
  const [part, setPart] = useState('acct')
  const [acctChoice, setAcctChoice] = useState('new')
  // logged in to a customer account: the card goes into that account; the email field is the business email (prefilled with the login email)
  const [me, setMe] = useState('')
  useEffect(() => { loadConfig().then(c => { if (c.admin && c.role === 'admin' && c.me?.email) { setMe(c.me.email); setF(v => ({ ...v, email: v.email || c.me.email })); setPart(p => p === 'acct' ? 'basic' : p) } }).catch(() => {}) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const form = useRef()
  const latest = useRef(f)
  latest.current = f
  const queue = useRef(Promise.resolve())
  const set = k => e => { const x = e.target.value; setF(v => ({ ...v, [k]: x })) }

  // saves to the server, one save at a time (the first one creates the request and gives back its token)
  function save(final = false) {
    const run = async () => {
      const v = latest.current
      if (!v.name.trim()) return
      const services = v.items.split('\n').map(l => l.trim()).filter(Boolean).slice(0, 20).map(l => {
        const [title, price = ''] = l.split(/\s+-\s+/) // "Hair Cut - 200": price after " - "
        return { title, price }
      })
      const { step: s, t, items: _i, _photo, _logo, _photoUp, _logoUp, account, sameAcct, ...rest } = v // eslint-disable-line no-unused-vars
      // the chosen business's design (theme, colour, icon, tagline, buttons) - the same as the preview, so the card admin opens matches it
      const { services: _s, title: _ti, businessType: _b, ...design } = cardForBusiness(v.businessType) // eslint-disable-line no-unused-vars
      const card = { ...design, ...rest, services, _files: {}, _blobs: {} }
      for (const [k, u, up] of [['photo', _photo, _photoUp], ['logo', _logo, _logoUp]]) if (u && u !== up) { card._files[k] = await dataToFile(u); card._blobs[k] = u }
      // whose account the card goes into (logged in: the server uses the login, whatever is sent)
      const accountEmail = me || (sameAcct ? v.email : account).trim()
      const r = await api.post('request', await cardFormData(card, { t, step: s + 1, accountEmail, ...(final ? { final: 1 } : {}) }))
      if (!final) setF(x => ({ ...x, t: r.t, _photoUp: _photo, _logoUp: _logo }))
      return r
    }
    return (queue.current = queue.current.catch(() => {}).then(run))
  }
  const nav = useNavigate()
  // "Finish my card" link from the reminder email (?t=token): bring back what they saved on our server
  useEffect(() => {
    const t = new URLSearchParams(location.search).get('t')
    if (!t || !/^[a-f0-9]{32}$/.test(t)) return
    api.get('requestGet', { t }).then(d => setF(v => ({ ...EMPTY, ...Object.fromEntries(Object.entries(d).filter(([k]) => k in EMPTY)), t, step: 0,
      _photo: v.t === t ? v._photo : '', _logo: v.t === t ? v._logo : '', _photoUp: v.t === t ? v._photoUp : '', _logoUp: v.t === t ? v._logoUp : '' })))
      .catch(x => setErr(x.message))
    setPart('basic') // coming back to finish: straight to the details
    history.replaceState(null, '', location.pathname)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // autosave a moment after they stop typing
  const sig = typed(f)
  useEffect(() => {
    if (!f.name.trim()) return
    const tm = setTimeout(() => save().catch(() => {}), 1500)
    return () => clearTimeout(tm)
  }, [sig]) // eslint-disable-line react-hooks/exhaustive-deps

  async function pick(k, file) {
    const s = file && await shrink(file, 800)
    if (!s) return file && setErr('That file is not a readable image. Use JPG, PNG or WEBP.')
    const url = await fileToData(s)
    setF(v => ({ ...v, [k]: url }))
  }

  // what is missing on the Basic details tab ('' = all fine)
  const basicError = () => {
    if (!f.name.trim() || !f.business.trim()) return 'Please enter your name and business name.'
    if (!f.businessType) return 'Please choose your type of business.'
    if (f.phone.replace(/\D/g, '').length < 10) return 'Please enter a valid mobile number.'
    if (!f.address.trim()) return 'Please enter your city or area.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) return 'Please enter a valid email - we send your card link and payment receipt there.'
    if (!me && !f.sameAcct && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.account.trim())) return 'Please enter a valid account (login) email, or tick "Use this email for my account too".'
    return ''
  }
  const top = () => form.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  const goTab = p => { setErr(''); setPart(p); top() }
  // Next on each tab: Account -> (log in, or) Basic -> More
  function step() {
    if (part === 'acct') return acctChoice === 'login' ? nav('/account?next=/create-my-card') : goTab('basic')
    const m = basicError(); if (m) return setErr(m)
    goTab('more')
  }

  async function next(e) {
    e.preventDefault() // checked here (not by the browser), so a missing detail on the other tab can be shown
    if (part !== 'more') return step() // Enter on an earlier tab = Next
    if (!e.nativeEvent?.submitter?.dataset?.send) return // only the "Next: Payment" button sends
    const bad = (tab, msg) => { setPart(tab); setErr(msg) }
    const m = basicError(); if (m) return bad('basic', m)
    setErr(''); setBusy(true)
    try {
      latest.current = { ...f, step: 0 }
      const r = await save(true)
      const who = { name: f.name, phone: f.phone, business: f.business }
      clearDraft(); setF(EMPTY); scrollTo(0, 0)
      // next: the Payment page for this request (it shows the thank-you after paying)
      if (r?.t) return nav(`/payment?t=${r.t}`)
      setSent(who)
    } catch (x) { setErr(x.message) }
    setBusy(false)
  }

  // what the printed card would look like with what they typed so far
  const base = cardForBusiness(f.businessType)
  const preview = { ...emptyCard(base.theme || 'legal'), ...(f.businessType ? {} : { brandIcon: 'briefcase', primary: '' }), ...base, name: f.name || 'Your Name', business: f.business || 'Your Business',
    title: f.title || base.title || '', phone: f.phone || DEMO_PHONE, email: f.email, address: f.address || 'Your city', website: f.website,
    _blobs: f._logo ? { logo: f._logo } : {} }

  const photo = (k, label, Icon) => <label className="sf-file">
    {f[k] ? <img src={f[k]} alt="" /> : <Icon />}
    <span><b>{label}</b><small>{f[k] ? 'Tap to change' : 'Optional'}</small></span>
    <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e => { pick(k, e.target.files[0]); e.target.value = '' }} />
  </label>

  return (
    <>
        {sent ? <div className="auth auth-page sf-done anim-up">
          <span className="sf-ok"><F.FaCircleCheck /></span>
          <h2>Thank you, {sent.name.split(' ')[0]}!</h2>
          <p>{full ? <>We got your details. We will check them and make your digital card ready - you get your card link on <b>{sent.phone}</b>.</>
            : <>We got your details. Our team will set up your card and contact you on <b>{sent.phone}</b> soon.</>}</p>
          <a className={`btn full ${full ? 'light' : 'big st-wa'}`} href={waLink(sent)} target="_blank" rel="noopener"><F.FaWhatsapp /> Message us on WhatsApp</a>
          {!full && <Link className="btn full light" to="/">Back to home</Link>}
        </div>

        : <div className={aside ? 'sf-split' : 'sf-solo'}>
        {aside && <header className="sf-head">
          <span className="kicker">Takes about 1 minute</span>
          <h1 className="sf-title">{title}</h1>
          <p className="sf-lead">Fill 5 quick details - our team designs your card and contacts you.</p>
          <ul className="sf-pts">
            <li><F.FaPenToSquare /> Fill basic details</li>
            <li><F.FaEye /> See your card live</li>
            <li><F.FaWhatsapp /> We contact you</li>
          </ul>
        </header>}
        {/* Enter / the phone Go key in a field never sends the form: on the first tabs it means Next, on the last nothing */}
        <form ref={form} className="auth auth-page sf anim-up" onSubmit={next} noValidate
          onKeyDown={e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); if (part !== 'more') step() } }}>
          {!aside && title && <h1 className="sf-title">{title}</h1>}
          {!aside && !full && <p className="sf-lead">Fill 5 quick details - we design your card and send it to you. Takes about 1 minute.</p>}
          {aside && <h2 className="sf-ftitle">Your details</h2>}

          {/* live preview of the printed card, changes as they type (on wide screens it sits in the side panel) */}
          <div className="sf-preview sf-prev-in" aria-hidden="true"><NfcCard card={preview} url={APP.home || 'https://example.com'} /></div>

          <div className="sf-tabs three" role="tablist" aria-label="Your details">
            {!me && <button type="button" role="tab" id="sf-tab-acct" aria-selected={part === 'acct'} aria-controls="sf-acct" className={part === 'acct' ? 'on' : ''} onClick={() => goTab('acct')}><F.FaCircleUser /> Account</button>}
            <button type="button" role="tab" id="sf-tab-basic" aria-selected={part === 'basic'} aria-controls="sf-basic" className={part === 'basic' ? 'on' : ''} onClick={() => goTab('basic')}><F.FaIdCard /> Basic details</button>
            <button type="button" role="tab" id="sf-tab-more" aria-selected={part === 'more'} aria-controls="sf-more" className={part === 'more' ? 'on' : ''} onClick={() => { const m = basicError(); m ? (setPart('basic'), setErr(m)) : goTab('more') }}><F.FaPlus /> More <small>optional</small></button>
          </div>
          {!me && <div className="sf-body sf-pane" id="sf-acct" role="tabpanel" aria-labelledby="sf-tab-acct" hidden={part !== 'acct'}>
            <fieldset className="sf-radios">
              <legend>Do you already have an account with us?</legend>
              <label className={acctChoice === 'new' ? 'on' : ''}><input type="radio" name="acct" value="new" checked={acctChoice === 'new'} onChange={() => setAcctChoice('new')} />
                <span><b>I am new</b><small>Fill the form now. Your account email is asked on the next tab.</small></span></label>
              <label className={acctChoice === 'login' ? 'on' : ''}><input type="radio" name="acct" value="login" checked={acctChoice === 'login'} onChange={() => setAcctChoice('login')} />
                <span><b>I already have an account</b><small>Log in first - this card then goes straight into your account.</small></span></label>
            </fieldset>
          </div>}
          <div className="sf-body sf-pane" id="sf-basic" role="tabpanel" aria-labelledby="sf-tab-basic" hidden={part !== 'basic'}>
            {me && <div className="sf-acct on"><F.FaCircleUser /><span>This card goes into your account <b>{me}</b>
                <small>Not you? <button type="button" onClick={() => api.post('logout', {}).then(() => location.reload())}>Log out</button> and log in with your own account.</small></span></div>}
            <label className="f"><span>Your name *</span><input required autoComplete="name" maxLength={80} placeholder="e.g. Rakesh Soni" value={f.name} onChange={set('name')} /></label>
            <label className="f"><span>Business name *</span><input required maxLength={120} placeholder="Your shop, clinic or company" value={f.business} onChange={set('business')} /></label>
            <div className="f"><span>Type of business *</span>
              {/* only the business types we make cards for: admin then applies that design in one click */}
              <BizSelect value={f.businessType} onChange={k => setF(v => ({ ...v, businessType: k, askType: businessOf(k)?.label || '' }))} /></div>
            <div className="sf-row">
              <label className="f"><span>Mobile number *</span><input required type="tel" autoComplete="tel" inputMode="tel" placeholder="98765 43210" value={f.phone} onChange={set('phone')} /></label>
              <label className="f"><span>City / area *</span><input required maxLength={200} placeholder="e.g. Karol Bagh, Delhi" value={f.address} onChange={set('address')} /></label>
            </div>
            <label className="f"><span>Business email *</span><input required type="email" inputMode="email" autoComplete="email" maxLength={120} placeholder="you@gmail.com" value={f.email} onChange={set('email')} />
              <small className="hint">Shown on your card. Bookings and enquiries from your card come here.</small></label>
            {me ? <p className="hint sf-acct-note">Account: <b>{me}</b> - password and account mails go there. You can use a different business email for each card.</p>
              : <div className="sf-acct-pick">
                <label className="check"><input type="checkbox" checked={f.sameAcct} onChange={e => { const x = e.target.checked; setF(v => ({ ...v, sameAcct: x })) }} /> Use this email for my account login too</label>
                {!f.sameAcct && <label className="f"><span>Account (login) email *</span><input type="email" inputMode="email" autoComplete="username" maxLength={120} placeholder="the email you log in with" value={f.account} onChange={set('account')} />
                  <small className="hint">Your account email. All your cards stay together in this one account, even with different business emails.</small></label>}
              </div>}

          </div>
          <div className="sf-body sf-pane" id="sf-more" role="tabpanel" aria-labelledby="sf-tab-more" hidden={part !== 'more'}>
              <div className="sf-row">
                <label className="f"><span>Your designation</span><input maxLength={80} placeholder="e.g. Owner, Doctor, Manager" value={f.title} onChange={set('title')} /></label>
                <label className="f"><span>WhatsApp number</span><input type="tel" inputMode="tel" placeholder="If different from mobile" value={f.whatsapp} onChange={set('whatsapp')} /></label>
              </div>
              <div className="sf-files">{photo('_photo', 'Your photo', F.FaUser)}{photo('_logo', 'Business logo', F.FaImage)}</div>
              <label className="f"><span>Your services / products</span>
                <textarea rows={4} maxLength={2000} placeholder={'One per line, price is optional\ne.g. Hair Cut - 200'} value={f.items} onChange={set('items')} /></label>
              <label className="f"><span>About your business</span><textarea rows={3} maxLength={1000} placeholder="What you do, since when, what makes you special" value={f.about} onChange={set('about')} /></label>
              <div className="sf-row">
                <label className="f"><span>Website</span><input maxLength={200} placeholder="www.yourshop.com" value={f.website} onChange={set('website')} /></label>
                <label className="f"><span>Google Maps link</span><input maxLength={300} placeholder="Paste from Google Maps" value={f.mapUrl} onChange={set('mapUrl')} /></label>
              </div>
              <div className="sf-row three">
                <label className="f"><span>Instagram</span><input maxLength={200} placeholder="Page link" value={f.instagram} onChange={set('instagram')} /></label>
                <label className="f"><span>Facebook</span><input maxLength={200} placeholder="Page link" value={f.facebook} onChange={set('facebook')} /></label>
                <label className="f"><span>YouTube</span><input maxLength={200} placeholder="Channel link" value={f.youtube} onChange={set('youtube')} /></label>
              </div>
              <label className="f"><span>Anything else?</span><textarea rows={2} maxLength={300} placeholder="e.g. card colour you like, timings" value={f.askNote} onChange={set('askNote')} /></label>
          </div>

          {err && <div className="alert err">{err}</div>}
          <div className="sf-nav">
            {part !== (me ? 'basic' : 'acct') && <button type="button" className="btn big light" onClick={() => goTab(part === 'more' ? 'basic' : 'acct')}><F.FaArrowLeft /> Back</button>}
            {part === 'more' ? <button key="send" type="submit" data-send="1" className="btn big" disabled={busy}>{busy ? 'Sending...' : <>Next: Payment <F.FaArrowRight /></>}</button>
              : <button key="next" type="button" className="btn big" onClick={step}>{part === 'acct' && acctChoice === 'login' ? <>Log in <F.FaArrowRight /></> : <>Next <F.FaArrowRight /></>}</button>}
          </div>
          <p className="sf-saved"><F.FaLock /><span>Your details go only to our team, to make your card. See our <a href={`${APP.base}privacy-policy`}>privacy policy</a>.</span></p>
        </form>
        {aside && <aside className="sf-side">
          <div className="sf-side-card">
            <span className="sf-side-k"><F.FaEye /> Live preview</span>
            <div className="sf-preview" aria-hidden="true"><NfcCard card={preview} url={APP.home || 'https://example.com'} /></div>
            <small>Your card changes as you type. Final design is made by our team.</small>
          </div>
          {aside}
        </aside>}
        </div>}
    </>
  )
}

// /create-my-card: a page made to be shared - only our logo, the form and a short "how it works"
// (no menu, footer, bottom tabs or chat button to pull the customer away). Admin approves it and the card goes live.
export default function Start() {
  useEffect(() => { document.title = APP.titles?.create || `Create My Card - ${APP.siteName}` }, [])
  return (
    <div className="site lp start solo">
      <header className="solo-hero">
        <div className="solo-brand"><img src="brand/emblem-sm.png" width="34" height="34" alt="" /><span className="gold-text">{APP.siteName}</span></div>
        <span className="solo-kicker"><F.FaClock /> Takes about 2 minutes</span>
        <h1>Create your digital visiting card</h1>
        <p>Fill in your details below. We design your card and, once we approve it, it goes live on its own link.</p>
        <ol className="solo-steps" aria-label="How it works">
          {STEPS.slice(0, 3).map(([I, t], i) => <li key={t}><span className="solo-ic"><I /><i>{i + 1}</i></span>{t}</li>)}
        </ol>
      </header>
      <main className="wrap start-in">
        <CardForm full title="" />
      </main>
      <p className="solo-foot">© {new Date().getFullYear()} {APP.siteName} · <a href={`${APP.base}privacy-policy`}>Privacy</a></p>
    </div>
  )
}

const waLink = who => waUrl(APP.whatsapp, MSG.formSent(who))
