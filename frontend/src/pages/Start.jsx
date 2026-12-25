import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import * as F from 'react-icons/fa6'
import { APP, api, cardFormData, shrink } from '../api'
import { businessOf } from '../businesses'
import BizSelect from '../components/BizSelect'
import { dataToFile, fileToData, useDraft } from '../draft'
import SiteHeader from '../components/SiteHeader'
import SiteFooter from '../components/SiteFooter'
import WhatsAppFab from '../components/WhatsAppFab'
import './landing.css'
import { MSG, waUrl } from '../messages'

const STEPS = [
  [F.FaPenToSquare, 'Fill in your details', 'Takes about 2 minutes'],
  [F.FaHeadset, 'We design your card', 'Design, buttons and photos of your services'],
  [F.FaCircleCheck, 'Your card goes live', 'On your own link, ready to share'],
  [F.FaIdCard, 'Get your NFC card', 'Tap it on any phone to share your card'],
]
const PARTS = [[F.FaUser, 'You'], [F.FaAddressBook, 'Contact'], [F.FaStore, 'Services']]
// t = private token of the request saved on our server; _photo / _logo = picked images as data URLs (so they stay in the draft),
// _photoUp / _logoUp = the image last uploaded (not sent again)
const EMPTY = { step: 0, t: '', name: '', title: '', business: '', businessType: '', askType: '', phone: '', whatsapp: '', email: '', website: '', address: '', mapUrl: '',
  about: '', items: '', instagram: '', facebook: '', youtube: '', askNote: '', _photo: '', _logo: '', _photoUp: '', _logoUp: '' }
// the details the owner typed (what autosave watches)
const typed = ({ t, step, _photoUp, _logoUp, ...v }) => JSON.stringify(v) // eslint-disable-line no-unused-vars

// "Create My Card": the owner sends everything we need for the card, step by step; admin picks the design, adds item photos and approves.
// Saved on our server as they go (admin sees even a half-filled form) and kept as a draft on the phone until it is sent.
export default function Start() {
  const [f, setF, clearDraft] = useDraft('create-card', EMPTY)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(null)
  const form = useRef()
  const latest = useRef(f)
  latest.current = f
  const queue = useRef(Promise.resolve())
  const set = k => e => { const x = e.target.value; setF(v => ({ ...v, [k]: x })) }
  const step = Math.min(f.step, PARTS.length - 1) // older drafts could be on a 4th step
  const last = step === PARTS.length - 1
  useEffect(() => { document.title = APP.titles?.create || `Create My Card - ${APP.siteName}` }, [])

  // saves to the server, one save at a time (the first one creates the request and gives back its token)
  function save(final = false) {
    const run = async () => {
      const v = latest.current
      if (!v.name.trim()) return
      const services = v.items.split('\n').map(l => l.trim()).filter(Boolean).slice(0, 20).map(l => {
        const [title, price = ''] = l.split(/\s+-\s+/) // "Hair Cut - 200": price after " - "
        return { title, price }
      })
      const { step: s, t, items: _i, _photo, _logo, _photoUp, _logoUp, ...rest } = v // eslint-disable-line no-unused-vars
      const card = { ...rest, services, _files: {}, _blobs: {} }
      for (const [k, u, up] of [['photo', _photo, _photoUp], ['logo', _logo, _logoUp]]) if (u && u !== up) { card._files[k] = await dataToFile(u); card._blobs[k] = u }
      const r = await api.post('request', await cardFormData(card, { t, step: s + 1, ...(final ? { final: 1 } : {}) }))
      if (!final) setF(x => ({ ...x, t: r.t, _photoUp: _photo, _logoUp: _logo }))
    }
    return (queue.current = queue.current.catch(() => {}).then(run))
  }
  // autosave a moment after they stop typing
  const sig = typed(f)
  useEffect(() => {
    if (!f.name.trim()) return
    const tm = setTimeout(() => save().catch(() => {}), 1500)
    return () => clearTimeout(tm)
  }, [sig]) // eslint-disable-line react-hooks/exhaustive-deps

  function go(to) {
    setErr(''); setF(v => ({ ...v, step: to }))
    form.current?.scrollIntoView({ block: 'start' })
  }
  async function pick(k, file) {
    const s = file && await shrink(file, 800)
    if (!s) return file && setErr('That file is not a readable image. Use JPG, PNG or WEBP.')
    const url = await fileToData(s)
    setF(v => ({ ...v, [k]: url }))
  }

  async function next(e) {
    e.preventDefault() // the browser has already checked the required fields of this step
    if (step === 0 && !f.businessType) return setErr('Please choose your type of business.')
    if (step === 1 && f.phone.replace(/\D/g, '').length < 10) return setErr('Please enter a valid mobile number.')
    setErr(''); setBusy(true)
    try {
      latest.current = { ...f, step: last ? step : step + 1 }
      await save(last)
      if (!last) { setBusy(false); return go(step + 1) }
      const who = { name: f.name, phone: f.phone, business: f.business }
      clearDraft(); setF(EMPTY); setSent(who); scrollTo(0, 0)
      // phones: open WhatsApp with the message ready (back in the browser they see the thank-you screen); computers stay on it
      if (window.matchMedia('(pointer: coarse)').matches) location.href = waLink(who)
    } catch (x) { setErr(x.message) }
    setBusy(false)
  }

  const photo = (k, label, Icon) => <label className="sf-file">
    {f[k] ? <img src={f[k]} alt="" /> : <Icon />}
    <span><b>{label}</b><small>{f[k] ? 'Tap to change' : 'Optional'}</small></span>
    <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e => { pick(k, e.target.files[0]); e.target.value = '' }} />
  </label>

  return (
    <div className="site lp start">
      <SiteHeader />
      <main className="wrap start-in">
        {sent ? <div className="auth auth-page sf-done anim-up">
          <span className="sf-ok"><F.FaCircleCheck /></span>
          <h2>Thank you, {sent.name.split(' ')[0]}!</h2>
          <p>We got your details. Our team will set up your card and contact you on <b>{sent.phone}</b> soon.</p>
          <a className="btn full big st-wa" href={waLink(sent)} target="_blank" rel="noopener"><F.FaWhatsapp /> Message us on WhatsApp</a>
          <Link className="btn full light" to="/">Back to home</Link>
        </div>

        : <form ref={form} className="auth auth-page sf anim-up" onSubmit={next}>
          <h1 className="sf-title">Create My Card</h1>
          <p className="sf-lead">Step {step + 1} of {PARTS.length} · takes about 2 minutes · only fields with * are needed</p>
          <ol className="sf-steps" style={{ '--n': PARTS.length }}>
            {PARTS.map(([I, t], i) => <li key={t} className={i === step ? 'on' : i < step ? 'done' : ''}>
              <button type="button" disabled={i > step} onClick={() => go(i)} aria-label={`Step ${i + 1}: ${t}`}>{i < step ? <F.FaCheck /> : <I />}</button><span>{t}</span>
            </li>)}
          </ol>

          <div className="sf-body" key={step}>
            {step === 0 && <>
              <label className="f"><span>Your name *</span><input required autoComplete="name" maxLength={80} value={f.name} onChange={set('name')} /></label>
              <label className="f"><span>Your designation</span><input maxLength={80} placeholder="e.g. Owner, Doctor, Manager" value={f.title} onChange={set('title')} /></label>
              <label className="f"><span>Business name *</span><input required maxLength={120} placeholder="Your shop, clinic or company" value={f.business} onChange={set('business')} /></label>
              <div className="f"><span>Type of business *</span>
                {/* only the business types we make cards for: admin then applies that design in one click */}
                <BizSelect value={f.businessType} onChange={k => setF(v => ({ ...v, businessType: k, askType: businessOf(k)?.label || '' }))} /></div>
            </>}
            {step === 1 && <>
              <label className="f"><span>Mobile number *</span><input required type="tel" autoComplete="tel" placeholder="+91 98765 43210" value={f.phone} onChange={set('phone')} /></label>
              <label className="f"><span>WhatsApp number</span><input type="tel" placeholder="Only if different from mobile" value={f.whatsapp} onChange={set('whatsapp')} /></label>
              <label className="f"><span>Email</span><input type="email" autoComplete="email" maxLength={120} placeholder="Enquiries from your card come here" value={f.email} onChange={set('email')} /></label>
              <label className="f"><span>Address / city *</span><input required maxLength={200} placeholder="Shop no., area, city" value={f.address} onChange={set('address')} /></label>
              <details className="sf-more" open={!!(f.mapUrl || f.website) || undefined}>
                <summary><F.FaPlus /> Add Google Maps link or website <small>(optional)</small></summary>
                <label className="f"><span>Google Maps link</span><input maxLength={300} placeholder="Paste the link from Google Maps" value={f.mapUrl} onChange={set('mapUrl')} /></label>
                <label className="f"><span>Website</span><input maxLength={200} placeholder="e.g. www.yourshop.com" value={f.website} onChange={set('website')} /></label>
              </details>
            </>}
            {step === 2 && <>
              <label className="f"><span>Your services / products</span>
                <textarea rows={5} maxLength={2000} placeholder={'One per line, price is optional\ne.g. Hair Cut - 200\nFacial - 800'} value={f.items} onChange={set('items')} /></label>
              <label className="f"><span>About your business</span><textarea rows={3} maxLength={1000} placeholder="What you do, since when, what makes you special" value={f.about} onChange={set('about')} /></label>
              <div className="sf-files">{photo('_photo', 'Your photo', F.FaUser)}{photo('_logo', 'Business logo', F.FaImage)}</div>
              <details className="sf-more" open={!!(f.instagram || f.facebook || f.youtube || f.askNote) || undefined}>
                <summary><F.FaPlus /> Add social media or a note <small>(optional)</small></summary>
                <label className="f"><span>Instagram</span><input maxLength={200} placeholder="Link to your page" value={f.instagram} onChange={set('instagram')} /></label>
                <label className="f"><span>Facebook</span><input maxLength={200} placeholder="Link to your page" value={f.facebook} onChange={set('facebook')} /></label>
                <label className="f"><span>YouTube</span><input maxLength={200} placeholder="Link to your channel" value={f.youtube} onChange={set('youtube')} /></label>
                <label className="f"><span>Anything else?</span><textarea rows={2} maxLength={300} placeholder="e.g. card colour you like, timings" value={f.askNote} onChange={set('askNote')} /></label>
              </details>
            </>}
          </div>

          {err && <div className="alert err">{err}</div>}
          <div className="sf-nav">
            {step > 0 && <button type="button" className="btn light" onClick={() => go(step - 1)}><F.FaArrowLeft /> Back</button>}
            {last ? <button className="btn big st-wa" disabled={busy}>{busy ? 'Sending...' : <><F.FaWhatsapp /> Submit on WhatsApp</>}</button>
              : <button className="btn big" disabled={busy}>{busy ? 'Saving...' : <>Next <F.FaArrowRight /></>}</button>}
          </div>
          <p className="sf-saved"><F.FaLock /><span>What you type is sent to our team as you go, so we can help you set up your card. See our <a href={`${APP.base}privacy-policy`}>privacy policy</a>.</span></p>
        </form>}

        <section className="start-info">
          <h2 className="sf-how">How it works</h2>
          <ol className="start-steps">
            {STEPS.map(([I, t, d], i) => <li key={t}>
              <span className="start-ic"><I /><i>{i + 1}</i></span><span><b>{t}</b><small>{d}</small></span>
            </li>)}
          </ol>
        </section>
      </main>
      <SiteFooter />
      <WhatsAppFab />
    </div>
  )
}

const waLink = who => waUrl(APP.whatsapp, MSG.formSent(who))
