import * as F from 'react-icons/fa6'
import { Icon, ICONS } from '../icons'
import { ACTIONS, THEMES, sampleFor } from '../themes'
import { PATTERNS, patternOf } from '../patterns'
import { img, itemImg, shrink } from '../api'
import SeoPreview, { cardSeo } from './SeoPreview'

const ICON_OPTIONS = Object.entries(ICONS).map(([k, [label]]) => <option key={k} value={k}>{label}</option>)

// `sections` limits which parts are shown (used by the step-by-step card wizard); all parts when not given
// `owner`: the owner fills in from their link - business type and item buttons are admin's choice
// `expanded`: every section open (step-by-step editors)
export default function CardForm({ card, onChange, admin = false, owner = false, expanded = false, sections }) {
  const show = k => !sections || sections.includes(k)
  const set = patch => onChange({ ...card, ...patch })
  const input = (k, label, p = {}) => <label className="f"><span>{label}</span>
    <input value={card[k] || ''} onChange={e => set({ [k]: e.target.value })} {...p} /></label>
  const area = (k, label, p = {}) => <label className="f full"><span>{label}</span>
    <textarea rows={3} value={card[k] || ''} onChange={e => set({ [k]: e.target.value })} {...p} /></label>

  // "Custom colour" keeps the card's current colour; any other design brings its own colour
  const pickTheme = theme => set({ theme, primary: theme === 'custom' ? colour : THEMES[theme].primary })
  const colour = card.primary || THEMES[card.theme]?.primary || '#0b3a8f'
  // the tile that is lit is the one that matches what the card really shows: a business colour that is not
  // a design's own colour (e.g. a dietitian's blue on the "Red & White" design) lights "Custom colour"
  const sameColour = (x, y) => (x || '').toLowerCase() === (y || '').toLowerCase()
  const litTheme = sameColour(colour, THEMES[card.theme]?.primary) ? card.theme : 'custom'

  async function pickFile(k, file) {
    if (!file) return
    const f = await shrink(file, k === 'logo' ? 600 : 1200)
    if (!f) return alert('That file is not a readable image. Use JPG, PNG or WEBP.')
    set({ _files: { ...card._files, [k]: f }, _blobs: { ...card._blobs, [k]: URL.createObjectURL(f) }, _remove: { ...card._remove, [k]: false } })
  }
  const removeFile = k => set({ _files: { ...card._files, [k]: null }, _blobs: { ...card._blobs, [k]: '' }, _remove: { ...card._remove, [k]: !!card[k] } })
  const upload = (k, label, hint) => (
    <div className="up">
      <div className="up-prev">{img(card, k) ? <img src={img(card, k)} alt="" /> : <F.FaImage />}</div>
      <div>
        <b>{label}</b><small>{hint}</small>
        <div className="up-btns">
          <label className="btn sm light">{img(card, k) ? 'Change' : 'Upload'}
            <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e => { pickFile(k, e.target.files[0]); e.target.value = '' }} /></label>
          {img(card, k) && <button type="button" className="btn sm ghost" onClick={() => removeFile(k)}>Remove</button>}
        </div>
      </div>
    </div>
  )

  const services = card.services || []
  const setSvc = (i, patch) => set({ services: services.map((s, j) => j === i ? { ...s, ...patch } : s) })
  const isProducts = card.offerType === 'products'
  const noun = isProducts ? 'product' : 'service'
  async function pickItemImg(i, file) {
    if (!file) return
    const f = await shrink(file, 900)
    if (!f) return alert('That file is not a readable image. Use JPG, PNG or WEBP.')
    setSvc(i, { _file: f, _blob: URL.createObjectURL(f) })
  }
  const actions = [0, 1, 2, 3].map(i => card.actions?.[i] || '')

  return (
    <div className="form">
      {show('design') && <details open className="sec">
        <summary><F.FaPalette /> Design & Theme</summary>
        <div className="themes">
          {Object.entries(THEMES).map(([k, t]) => (
            <button type="button" key={k} className={litTheme === k ? 'on' : ''} onClick={() => pickTheme(k)}>
              <i style={{ background: t.mode === 'dark' ? `linear-gradient(135deg, ${t.dark} 55%, ${t.primary} 55%)` : `linear-gradient(135deg, ${k === 'custom' && litTheme === 'custom' ? colour : t.primary} 55%, #fff 55%)` }} />
              {t.label}
            </button>
          ))}
        </div>
        <div className="grid">
          <label className="f"><span>Main colour</span>
            <div className="color"><input type="color" value={colour} onChange={e => set({ primary: e.target.value })} /><code>{card.primary || THEMES[card.theme]?.primary}</code></div></label>
          <label className="f"><span>Pattern (fits the business type by itself)</span>
            <select value={card.pattern || ''} onChange={e => set({ pattern: e.target.value })}>
              <option value="">Automatic - {PATTERNS[patternOf({ ...card, pattern: '' })]}</option>
              {Object.entries(PATTERNS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select></label>
          <label className="check"><input type="checkbox" checked={!!card.verified} onChange={e => set({ verified: e.target.checked })} /> Show verified tick on photo</label>
          <button type="button" className="btn sm light" onClick={() => set(sampleFor(card.theme))}><F.FaWandMagicSparkles /> Fill sample data for this theme</button>
        </div>
      </details>}

      {show('media') && <details open className="sec">
        <summary><F.FaImage /> Photo & Logo</summary>
        <div className="grid">
          {upload('photo', 'Your photo', 'Square face photo looks best')}
          {upload('logo', 'Business logo', 'PNG with transparent background')}
        </div>
      </details>}

      {show('basic') && <details open className="sec">
        <summary><F.FaIdCard /> Basic Details</summary>
        <div className="grid">
          {input('name', 'Your name *', { required: true, placeholder: 'e.g. Rahul Sharma' })}
          {input('title', 'Profession / designation', { placeholder: 'e.g. Owner / Doctor / Consultant' })}
          {input('business', 'Business / brand name', { placeholder: 'Your shop, clinic or company name' })}
          {input('qualification', 'Qualification', { placeholder: 'e.g. MBA, BDS (optional)' })}
          {input('tagline', 'Tagline (short)', { placeholder: 'A short line people remember' })}
          {input('headline', 'Headline', { placeholder: 'One line about what you offer' })}
          {input('footer', 'Footer line', { placeholder: 'e.g. Quality · Trust · Service' })}
        </div>
      </details>}

      {show('contact') && <details open className="sec">
        <summary><F.FaPhone /> Contact</summary>
        <div className="grid">
          {input('phone', 'Phone *', { required: true, type: 'tel', placeholder: '+91 98765 43210' })}
          {input('whatsapp', 'WhatsApp (with country code)', { placeholder: '919876543210' })}
          {input('email', 'Email', { type: 'email' })}
          {input('website', 'Company website (printed on your card)', { placeholder: 'e.g. www.yourbusiness.com' })}
          {input('address', 'Address (shown on map)', { placeholder: 'Shop no., street, area, city' })}
          {input('mapUrl', 'Google Maps link (optional)')}
        </div>
      </details>}

      {show('buttons') && <details open className="sec">
        <summary><F.FaHandPointer /> Buttons</summary>
        <p className="hint">The 4 big buttons under your name:</p>
        <div className="grid four">
          {actions.map((a, i) => <label className="f" key={i}><span>Button {i + 1}</span>
            <select value={a} onChange={e => { const n = [...actions]; n[i] = e.target.value; set({ actions: n.filter(Boolean) }) }}>
              <option value="">- none -</option>
              {Object.entries(ACTIONS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select></label>)}
        </div>
        {(() => { const has = { call: card.phone, whatsapp: card.whatsapp || card.phone, email: card.email, location: card.address || card.mapUrl, website: card.website }
          const bad = actions.filter(x => x in has && !has[x])
          return bad.length > 0 && <p className="form-warn"><F.FaTriangleExclamation /> {bad.map(x => ACTIONS[x]).join(', ')}: {bad.length > 1 ? 'these buttons are' : 'this button is'} hidden on the card until the {bad.length > 1 ? 'details are' : 'detail is'} added in Contact.</p> })()}
        <p className="hint">Main button (also used by "Booking" and the promo banner):</p>
        <div className="grid">
          {input('ctaLabel', 'Button text', { placeholder: 'e.g. Book Appointment / Order Now' })}
          <label className="f"><span>Opens</span>
            <select value={card.ctaType} onChange={e => set({ ctaType: e.target.value })}>
              <option value="contact">Booking / enquiry form</option><option value="call">Phone call</option>
              <option value="email">Email</option><option value="link">A website link</option>
            </select></label>
          {card.ctaType === 'link' && input('ctaUrl', 'Link (booking page, form...)')}
        </div>
      </details>}

      {show('offer') && <details open className="sec">
        <summary><F.FaBriefcase /> About & {isProducts ? 'Products' : 'Services'}</summary>
        {area('about', 'About you / your business', { maxLength: 2000 })}
        {!owner && <div className="f full"><span>What does your business offer?</span>
          <div className="seg">
            <button type="button" className={!isProducts ? 'on' : ''} onClick={() => set({ offerType: 'services' })}><F.FaHandshake /> Services<small>Clinic, lawyer, repair, salon...</small></button>
            <button type="button" className={isProducts ? 'on' : ''} onClick={() => set({ offerType: 'products' })}><F.FaBagShopping /> Products<small>Shop, store, seller...</small></button>
          </div>
        </div>}
        <p className="hint">Only the name is needed - fill what you know. Each {noun} gets its own page{owner ? '' : <> with a {isProducts ? '"Order on WhatsApp"' : '"Book Appointment"'} button</>}. Empty fields are hidden.</p>
        <div className="svcs">
          {services.map((s, i) => (
            <div className="item-ed" key={i}>
              <div className="item-top">
                {owner ? <span className="item-ph">{itemImg(s) ? <img src={itemImg(s)} alt="" /> : <Icon name={s.icon} />}</span> // photos are added by admin
                  : <label className="item-ph" title="Add photo">{itemImg(s) ? <img src={itemImg(s)} alt="" /> : <Icon name={s.icon} />}
                  <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e => { pickItemImg(i, e.target.files[0]); e.target.value = '' }} /></label>}
                <input className="item-name" placeholder={`${isProducts ? 'Product' : 'Service'} name *`} value={s.title} onChange={e => setSvc(i, { title: e.target.value })} />
                <button type="button" className="icon-btn" aria-label="Remove" onClick={() => set({ services: services.filter((_, j) => j !== i) })}><F.FaTrash /></button>
              </div>
              <details className="item-more">
                <summary>More details ({owner ? '' : 'photo, '}price, key points...)</summary>
                <div className="grid">
                  {!owner && <label className="f"><span>Icon (shown if no photo)</span><select value={s.icon} onChange={e => setSvc(i, { icon: e.target.value })}>{ICON_OPTIONS}</select></label>}
                  <label className="f"><span>{isProducts ? 'Selling price' : 'Price'}</span><input placeholder="e.g. 500" value={s.price || ''} onChange={e => setSvc(i, { price: e.target.value })} /></label>
                  {isProducts && <label className="f"><span>MRP (shows the discount)</span><input placeholder="e.g. 700" value={s.mrp || ''} onChange={e => setSvc(i, { mrp: e.target.value })} /></label>}
                  {isProducts && <label className="f"><span>Category (for filters)</span><input list="item-cats" placeholder="e.g. Men / Rings / Snacks" value={s.category || ''} onChange={e => setSvc(i, { category: e.target.value })} /></label>}
                  {isProducts && <label className="check"><input type="checkbox" checked={s.stock === 'out'} onChange={e => setSvc(i, { stock: e.target.checked ? 'out' : '' })} /> Out of stock</label>}
                  <label className="f"><span>Price note</span><input placeholder={isProducts ? 'per piece / incl. GST' : 'onwards / per visit'} value={s.unit || ''} onChange={e => setSvc(i, { unit: e.target.value })} /></label>
                  {!isProducts && <label className="f"><span>Time taken</span><input placeholder="e.g. 1 hour / same day" value={s.duration || ''} onChange={e => setSvc(i, { duration: e.target.value })} /></label>}
                  {!owner && <label className="f"><span>Button on its page</span>
                    <select value={s.action || ''} onChange={e => setSvc(i, { action: e.target.value })}>
                      <option value="">{isProducts ? 'Order on WhatsApp' : 'Book Appointment'} (default)</option>
                      <option value="book">Book Appointment</option><option value="whatsapp">Order / ask on WhatsApp</option>
                      <option value="call">Call Now</option><option value="enquire">Send Enquiry</option>
                    </select></label>}
                  <label className="f full"><span>Short description</span><textarea rows={2} maxLength={300} placeholder="One or two simple lines" value={s.desc || ''} onChange={e => setSvc(i, { desc: e.target.value })} /></label>
                  <label className="f full"><span>{isProducts ? 'Highlights' : 'What the customer gets'} (one per line)</span><textarea rows={3} placeholder={isProducts ? '1 year warranty\nFree home delivery' : 'Full check-up\nWritten report'}
                    value={(s.points || []).join('\n')} onChange={e => setSvc(i, { points: e.target.value.split('\n') })} /></label>
                  {!isProducts && <label className="f full"><span>How it helps the customer (one per line)</span><textarea rows={3} placeholder={'Pain goes away faster\nSaves a trip to the hospital'}
                    value={(s.helps || []).join('\n')} onChange={e => setSvc(i, { helps: e.target.value.split('\n') })} /></label>}
                  {!owner && (s.img || s._blob) && <button type="button" className="btn sm ghost" onClick={() => setSvc(i, { img: '', _file: null, _blob: '' })}>Remove photo</button>}
                </div>
              </details>
            </div>
          ))}
          {isProducts && <datalist id="item-cats">{[...new Set(services.map(x => x.category).filter(Boolean))].map(c => <option key={c} value={c} />)}</datalist>}
          {services.length < 20 && <button type="button" className="btn sm light" onClick={() => set({ services: [...services, { icon: isProducts ? 'tag' : 'star', title: '' }] })}>
            <F.FaPlus /> Add {noun}</button>}
        </div>
      </details>}

      {show('promo') && <details open={owner || expanded} className="sec">
        <summary><F.FaBullhorn /> Promo Banner{owner ? '' : ' & Rating'}</summary>
        <div className="grid">
          {input('promoTitle', 'Promo banner title', { placeholder: 'Get Expert Legal Advice' })}
          {input('promoButton', 'Promo button text', { placeholder: 'Contact Now' })}
          {!owner && input('rating', 'Google rating (optional)', { placeholder: '4.9' })}
          {!owner && input('reviewCount', 'Number of reviews (optional)', { placeholder: '120+' })}
        </div>
      </details>}

      {admin && show('seo') && (() => { const auto = cardSeo(card)
        return <details open={expanded} className="sec">
          <summary><F.FaMagnifyingGlass /> SEO (Google)</summary>
          <p className="hint">Leave these empty to use the automatic text shown in grey.</p>
          <div className="grid">
            <label className="f full"><span>Google title</span><input maxLength={90} placeholder={auto.title} value={card.seoTitle || ''} onChange={e => set({ seoTitle: e.target.value })} /></label>
            <label className="f full"><span>Google description</span><textarea rows={3} maxLength={300} placeholder={auto.description} value={card.seoDesc || ''} onChange={e => set({ seoDesc: e.target.value })} /></label>
            <label className="f full"><span>Keywords (comma separated)</span><input maxLength={300} placeholder="e.g. dentist in Uttam Nagar, root canal Delhi" value={card.seoKeywords || ''} onChange={e => set({ seoKeywords: e.target.value })} /></label>
          </div>
          <SeoPreview title={card.seoTitle || auto.title} description={card.seoDesc || auto.description} url={card.url || `${location.host}/c/${card.slug || 'your-card'}`} />
        </details> })()}

      {show('social') && <details open={owner || expanded} className="sec">
        <summary><F.FaShareNodes /> Social Links</summary>
        <div className="grid">
          {input('instagram', 'Instagram URL')}{input('facebook', 'Facebook URL')}{input('youtube', 'YouTube URL')}
          {input('linkedin', 'LinkedIn URL')}{input('twitter', 'X / Twitter URL')}
        </div>
      </details>}
    </div>
  )
}
