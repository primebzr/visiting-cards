import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import * as F from 'react-icons/fa6'
import { Icon } from '../icons'
import { themeOf, themeVars } from '../themes'
import { APP, apiUrl, digits, img, itemImg as photoOf } from '../api'

// services show their icon, not a photo (set to true to show item photos again)
const SERVICE_PHOTOS = false
const itemImg = s => (SERVICE_PHOTOS ? photoOf(s) : '')
import { useInstall } from './install'
import Qr from './Qr'
import EnquiryForm, { FORMS } from './EnquiryForm'
import Shop, { Cart, offPct, priceNum, rupees } from './Shop'
import Testimonials from './Testimonials'
import MyRequests from './MyRequests'
import { MSG, waUrl } from '../messages'

function cardLinks(card) {
  const wa = digits(card.whatsapp || card.phone)
  const tel = card.phone ? 'tel:' + card.phone.replace(/[^\d+]/g, '') : ''
  const mail = card.email ? 'mailto:' + card.email : ''
  const map = card.mapUrl || (card.address ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(card.address) : '')
  return { wa, tel, mail, map, web: card.website } // wa = WhatsApp number (links via waUrl)
}

const SOCIALS = [['instagram', F.FaInstagram, '#e1306c'], ['facebook', F.FaFacebookF, '#1877f2'], ['youtube', F.FaYoutube, '#ff0000'],
  ['linkedin', F.FaLinkedinIn, '#0a66c2'], ['twitter', F.FaXTwitter, '#111111']]
const NEW_TAB = { target: '_blank', rel: 'noopener' } // only WhatsApp opens separately (it opens the app); everything else stays on this page
const ext = href => /^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(href || '') ? NEW_TAB : {}

const TABS = ['home', 'about', 'services', 'reviews', 'contact', 'cart']
const FORM_HASH = { book: 'booking', message: 'message', callback: 'callback', order: 'order' }
const BAR_PAUSE = 7 * 24 * 3600 * 1000 // install popup stays away for 7 days after it was closed
const EXTRA_SCROLL = 0           // Home tab fits the screen: no scrolling (first less spacing, then shrink)
const MIN_FIT = 0.78             // ...but never smaller than this
// phones dial "tel:" links; on laptops that link is often grabbed by the WhatsApp desktop app, so show the number instead
const canDial = () => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches

// every page of the card has its own #hash, so the phone's Back button and shared links work
// '' home, #about #services #reviews #contact, #item-2 (one service/product), #book #message #callback (forms)
function parseHash(h) {
  h = h.replace(/^#/, '')
  if (FORM_HASH[h]) return { form: FORM_HASH[h] }
  const m = /^item-(\d+)$/.exec(h)
  if (m) return { item: +m[1] }
  return { tab: TABS.includes(h) ? h : 'home' }
}
const hashOf = v => v.form ? Object.keys(FORM_HASH).find(k => FORM_HASH[k] === v.form) : v.item != null ? `item-${v.item}` : v.tab === 'home' ? '' : v.tab

// "500" -> "₹500", "1,500" -> "₹1,500"; other text ("On request") stays as it is
// small action buttons show at most two words, one per line, never split mid-word:
// "Book Appointment Now" -> "Book / Appointment", "Book Repair Service" -> "Book / Service"
const shortLabel = l => {
  const w = l.replace(/\s+now$/i, '').split(/\s+/)
  return w.length > 2 ? `${w[0]} ${w[w.length - 1]}` : w.join(' ')
}

const fmtPrice = p => !p ? '' : /^[\d,.\s]+$/.test(p) ? '₹' + Number(p.replace(/[,\s]/g, '')).toLocaleString('en-IN') : p

export function Stars({ value, size = 14 }) {
  return <span className="cv-stars" style={{ fontSize: size }}>
    {[1, 2, 3, 4, 5].map(i => value >= i ? <F.FaStar key={i} /> : value >= i - 0.5 ? <F.FaStarHalfStroke key={i} /> : <F.FaRegStar key={i} />)}
  </span>
}

export default function CardView({ card, stats = {}, url, preview = false }) {
  const t = themeOf(card)
  const L = cardLinks(card)
  const [view, setView] = useState(() => preview || typeof location === 'undefined' ? { tab: 'home' } : parseHash(location.hash))
  const [sheet, setSheet] = useState(null) // small popups: 'call' (laptop) and 'ios' (install steps)
  const [toast, setToast] = useState('')
  const [sentTick, setSentTick] = useState(0) // bumps after a form is sent, so the request lists reload
  const body = useRef()
  const fit = useRef()
  const depth = useRef(0) // pages opened inside the card (so Back can use the browser history)
  const inst = useInstall()
  // install popup: hidden for 15 minutes after the visitor closes it
  const [hideBar, setHideBar] = useState(() => { try { return Date.now() - +(localStorage.getItem('installBarClosed') || 0) < BAR_PAUSE } catch { return false } })
  const [popReady, setPopReady] = useState(false) // popup appears a moment after the card opens
  useEffect(() => { const t = setTimeout(() => setPopReady(true), 20000); return () => clearTimeout(t) }, []) // only after the visitor has looked at the card for a while
  const closeBar = () => { setHideBar(true); try { localStorage.setItem('installBarClosed', String(Date.now())) } catch { /* ignore */ } }
  useEffect(() => { // bring it back when the 15 minutes are over, even if the page stays open
    if (!hideBar) return
    let left = BAR_PAUSE
    try { left = BAR_PAUSE - (Date.now() - +(localStorage.getItem('installBarClosed') || 0)) } catch { /* ignore */ }
    const t = setTimeout(() => setHideBar(false), Math.max(0, left))
    return () => clearTimeout(t)
  }, [hideBar])
  useEffect(() => {
    if (preview) return
    const pop = () => { depth.current = Math.max(0, depth.current - 1); setView(parseHash(location.hash)); setSheet(null) }
    window.addEventListener('popstate', pop)
    return () => window.removeEventListener('popstate', pop)
  }, [preview])

  const tab = view.form ? 'form' : view.item != null ? 'item' : view.tab
  const brand = card.business || card.name || 'Your Business'
  const name = card.name || 'Your Name'
  const photo = img(card, 'photo'), logo = img(card, 'logo')
  const services = (card.services || []).filter(s => s.title)
  const isProducts = false // Tip-Top-NFC cards are service based: every card shows the service list (no shop, cart or wishlist)
  const offerLabel = isProducts ? 'Our Products' : 'Our Services'
  const noun = isProducts ? 'product' : 'service'
  const city = card.address ? card.address.split(',').pop().trim() : ''
  // shops: cart { title: qty } and wishlist [titles], remembered on this phone for each card
  const shopKey = `shop:${card.slug}`
  const [shop, setShop] = useState(() => {
    try { return (!preview && JSON.parse(localStorage.getItem(shopKey))) || { cart: {}, wish: [] } } catch { return { cart: {}, wish: [] } }
  })
  useEffect(() => { if (!preview) try { localStorage.setItem(shopKey, JSON.stringify(shop)) } catch { /* ignore */ } }, [shop, shopKey, preview])
  const setQty = (title, qty) => setShop(v => { const cart = { ...v.cart }; if (qty > 0) cart[title] = qty; else delete cart[title]; return { ...v, cart } })
  const addToCart = title => { setQty(title, (shop.cart[title] || 0) + 1); say('Added to cart', 'cart') }
  const toggleWish = title => setShop(v => ({ ...v, wish: v.wish.includes(title) ? v.wish.filter(x => x !== title) : [...v.wish, title] }))
  const cartCount = Object.values(shop.cart).reduce((a, b) => a + b, 0)
  const shareUrl = url || (typeof location !== 'undefined' ? location.href.split('#')[0] : '')
  const vcf = card.slug && !preview ? apiUrl('vcf', { slug: card.slug }) : ''
  // stars only from real reviews on this card (never a typed-in number)
  const rating = stats.count > 0 ? stats.avg : 0
  const count = stats.count || ''

  // Home tab: everything on one screen. Too tall? first tighten the spacing (cv-tight), then shrink everything together until it fits
  useLayoutEffect(() => {
    const box = body.current, el = fit.current
    if (tab !== 'home' || !box || !el) return
    const resize = () => {
      el.style.zoom = 1
      el.classList.remove('cv-tight')
      const room = box.clientHeight + EXTRA_SCROLL
      if (el.getBoundingClientRect().height > room + 1) el.classList.add('cv-tight')
      const fits = z => { el.style.zoom = z; return el.getBoundingClientRect().height <= room + 0.5 }
      if (fits(1)) return
      // a zoomed box re-flows (text wraps less), so look for the largest size that still fits
      if (!fits(MIN_FIT)) return
      let lo = MIN_FIT, hi = 1
      for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; if (fits(m)) lo = m; else hi = m }
      el.style.zoom = lo
    }
    let last = {} // size after our own fit: later changes (web font, reviews, pictures) fit again
    const fitNow = () => { resize(); last = { w: box.clientWidth, bh: box.clientHeight, h: el.offsetHeight } }
    fitNow()
    document.fonts?.ready.then(fitNow) // web font arrives later and changes the height
    const ro = new ResizeObserver(() => { if (box.clientWidth !== last.w || Math.abs(el.offsetHeight - last.h) > 1 || box.clientHeight !== last.bh) fitNow() })
    ro.observe(box); ro.observe(el)
    const imgs = [...el.querySelectorAll('img')]
    imgs.forEach(i => i.addEventListener('load', fitNow))
    return () => { ro.disconnect(); imgs.forEach(i => i.removeEventListener('load', fitNow)) }
  }, [tab, card, stats.count])

  // short message at the bottom; `action` = 'cart' adds a "View Cart" button
  const toastTimer = useRef()
  const say = (m, action) => { setToast({ m, action }); clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToast(''), 3000) }
  useEffect(() => {
    if (preview) return
    const h = () => say('Added to Home Screen! Open anytime like an app.')
    window.addEventListener('appinstalled', h)
    return () => window.removeEventListener('appinstalled', h)
  }, [preview])

  // open a page of the card
  function open(v) {
    setView(v); setSheet(null)
    body.current?.scrollTo({ top: 0 })
    if (preview) return
    const h = hashOf(v)
    // full path, not just "#h": the page has <base href=".../dist/">, so a bare hash would point into /dist/
    history.pushState(null, '', location.pathname + location.search + (h ? `#${h}` : ''))
    depth.current++
  }
  const go = k => open({ tab: k })
  const back = () => { if (!preview && depth.current > 0) history.back(); else open(view.form && view.preset?.service ? { tab: 'services' } : { tab: view.item != null ? 'services' : 'home' }) }
  const openItem = i => open({ item: i })
  const formLink = (type, preset) => ({ href: '#', onClick: e => { e.preventDefault(); open({ form: type, preset }) } })

  async function share() {
    setSheet(null)
    if (preview) return
    if (navigator.share) { try { await navigator.share({ title: brand, text: MSG.share(name, card.title || brand), url: shareUrl }) } catch { /* cancelled */ } }
    else { try { await navigator.clipboard.writeText(shareUrl); say('Card link copied!') } catch { say(shareUrl) } }
  }
  const install = () => { setSheet(null); inst.ios ? setSheet('ios') : inst.install() }
  const copy = async text => { try { await navigator.clipboard.writeText(text); say('Copied!') } catch { say(text) } }

  // only the WhatsApp button opens WhatsApp. Call dials on phones and shows the number on laptops.
  const callProps = canDial() && L.tel ? { href: L.tel } : { href: '#', onClick: e => { e.preventDefault(); setSheet('call') } }
  // main button ("Consult Now", "Book Appointment"...): a website link, email form, call, or the booking form
  const ctaProps = card.ctaType === 'link' && card.ctaUrl ? { href: card.ctaUrl, ...ext(card.ctaUrl) }
    : card.ctaType === 'email' ? formLink('message')
      : card.ctaType === 'call' && L.tel ? callProps
        : formLink('booking')
  const ctaLabel = card.ctaLabel || 'Contact Now'
  const CtaIcon = { call: F.FaPhone, email: F.FaEnvelope, link: F.FaArrowUpRightFromSquare }[card.ctaType] || F.FaCalendarCheck

  // [icon, label, link props, shown?] - a button whose detail was not filled in is not shown
  const ACT = {
    call: [F.FaPhone, 'Call', callProps, !!card.phone], whatsapp: [F.FaWhatsapp, 'WhatsApp', { href: L.wa && waUrl(L.wa, MSG.chat(brand)), ...NEW_TAB }, !!L.wa],
    email: [F.FaEnvelope, 'Email', formLink('message'), !!card.email], location: [F.FaLocationDot, 'Location', { href: L.map, ...ext(L.map) }, !!L.map],
    website: [F.FaGlobe, 'Website', { href: L.web, ...ext(L.web) }, !!L.web], booking: [F.FaCalendarDays, shortLabel(ctaLabel), ctaProps, true],
    save: [F.FaUserPlus, 'Save Contact', { href: vcf }, !!vcf],
    share: [F.FaShareNodes, 'Share', { href: '#', onClick: e => { e.preventDefault(); share() } }, true],
  }
  const actions = (card.actions?.length ? card.actions : ['call', 'whatsapp', 'email', 'location']).filter(a => ACT[a]?.[3])
  const actionButtons = list => list.filter(k => ACT[k]?.[3]).map(k => {
    const [I, label, props] = ACT[k]
    return <a key={k} className={k === 'whatsapp' ? 'wa' : ''} {...props} href={props.href || '#'}><I /><span>{label}</span></a>
  })

  // inside the editor preview, real links shouldn't navigate away (in-card buttons still work)
  const guard = preview ? { onClickCapture: e => { const a = e.target.closest('a'); if (a && a.getAttribute('href') !== '#') e.preventDefault() } } : {}

  const map = card.address ? <>
    <h3 className="cv-h"><F.FaLocationDot /> Where to find us</h3>
    <div className="cv-map">
      {preview ? <div className="cv-map-fake"><F.FaLocationDot /> {card.address}</div>
        : <iframe title="map" loading="lazy" src={`https://maps.google.com/maps?q=${encodeURIComponent(card.address)}&z=14&output=embed`} />}
      <a className="cv-map-btn" href={L.map} {...ext(L.map)}>View on Map <F.FaArrowRight /></a>
    </div>
  </> : null

  const avatar = (cls = 'cv-photo') => <div className={cls}>
    {photo ? <img src={photo} alt={name} /> : <span>{name.replace(/^(adv|dr|mr|mrs|ms|prof)\.?\s+/i, '').charAt(0)}</span>}
    {card.verified && <i className="cv-badge"><F.FaCheck /></i>}
  </div>
  const thumb = (s, cls) => <span className={cls}>{itemImg(s) ? <img src={itemImg(s)} alt="" loading="lazy" /> : <Icon name={s.icon} />}</span>
  const pageBar = title => <div className="cv-pagebar"><button onClick={back} aria-label="Back"><F.FaArrowLeft /></button><b>{title}</b></div>

  const home = <>
    {/* one layout for every card (as in the sample designs): theme colours + a pattern that fits the trade */}
    <div className={`cv-hero ${t.mode}`}>
      <div className="cv-top">
        <div className="cv-logo">{logo ? <img src={logo} alt="" /> : <Icon name={t.brandIcon} />}</div>
        <div className="cv-brand"><b>{brand}</b>{card.tagline && <small>{card.tagline}</small>}</div>
        <div className="cv-tools">
          {!preview && inst.canInstall && <button onClick={install} aria-label="Install app" title="Install app"><F.FaDownload /></button>}
          <button onClick={share} aria-label="Share card" title="Share card"><F.FaShareNodes /></button>
          {isProducts && services.length > 0 && <button onClick={() => go('cart')} aria-label="Cart" title="Cart"><F.FaCartShopping />{cartCount > 0 && <i key={cartCount}>{cartCount}</i>}</button>}
        </div>
      </div>
      {avatar()}
    </div>

    <div className="cv-id">
      {preview ? <h2 className="cv-nm">{name}</h2> : <h1 className="cv-nm">{name}</h1>}
      {card.title && <div className="cv-line">{card.title}</div>}
      {card.qualification && <small>{card.qualification}</small>}
      {card.headline && <em>{card.headline}</em>}
      {rating > 0 && <button className="cv-rate" onClick={() => go('reviews')}><Stars value={rating} /> <b>{rating}</b> {count && <small>({count} Reviews)</small>}</button>}
    </div>

    {actions.length > 0 && <div className={`cv-actions a-${t.actions}`}>{actionButtons(actions)}</div>}

    {card.about && <button className="cv-row" onClick={() => go('about')}>
      <span className="cv-row-ic"><F.FaHandshake /></span>
      <span><b>About Me</b><small>{card.about}</small></span><F.FaChevronRight />
    </button>}

    {services.length > 0 && <button className="cv-row" onClick={() => go('services')}>
      <span className="cv-row-ic"><Icon name={services[0].icon} /></span>
      <span><b>{offerLabel}</b><small>{services.map(s => s.title).join(', ')}</small></span><F.FaChevronRight />
    </button>}

    <a className="cv-cta" {...ctaProps}><CtaIcon /> {ctaLabel} <F.FaArrowRight /></a>

    {SOCIALS.some(([k]) => card[k]) && <div className="cv-socials">
      {SOCIALS.filter(([k]) => card[k]).map(([k, I, c]) => <a key={k} href={card[k]} {...ext(card[k])} style={{ color: c }} aria-label={k}><I /></a>)}
    </div>}

    <div className="cv-foot"><span>{card.footer || card.tagline || brand}</span>
      {/* every card invites its visitors to make their own (and links back to our website) */}
      <a className="cv-made" href={`${APP.home || APP.base}create-my-card`}><F.FaIdCard /> Want a card like this? <b>Create My Card</b></a>
    </div>
  </>

  const aboutTab = <>
    <div className="ab-head">
      {avatar('ab-photo')}
      <div>
        <h2>{name}</h2>
        {card.title && <p className="ab-title">{card.title}</p>}
        {card.qualification && <p className="ab-sub"><F.FaGraduationCap /> {card.qualification}</p>}
        {brand !== name && <p className="ab-sub"><F.FaBuilding /> {brand}</p>}
      </div>
    </div>
    <div className="ab-facts">
      {rating > 0 && <button onClick={() => go('reviews')}><F.FaStar /><b>{rating}</b><small>Rating</small></button>}
      {card.verified && <span><F.FaCircleCheck /><b>Verified</b><small>Profile</small></span>}
      {services.length > 0 && <button onClick={() => go('services')}><F.FaBriefcase /><b>{services.length}</b><small>{isProducts ? 'Products' : 'Services'}</small></button>}
      {city && <span><F.FaLocationDot /><b>{city}</b><small>Location</small></span>}
    </div>
    {card.about && <section className="ab-card"><h4><F.FaHandshake /> Who we are</h4><p>{card.about}</p></section>}
    {card.headline && <section className="ab-card ab-quote"><F.FaQuoteLeft /><p>{card.headline}</p></section>}
    {services.length > 0 && <section className="ab-card">
      <h4><F.FaBriefcase /> What we {isProducts ? 'sell' : 'do'}</h4>
      <div className="ab-chips">{services.map((s, i) => <button key={i} onClick={() => openItem(i)}><Icon name={s.icon} /> {s.title}</button>)}</div>
    </section>}
    {['call', 'whatsapp', 'email', 'location'].some(k => ACT[k][3]) && <section className="ab-card"><h4><F.FaHeadset /> Talk to us</h4>
      <div className={`cv-actions a-${t.actions} ab-acts`}>{actionButtons(['call', 'whatsapp', 'email', 'location'])}</div></section>}
    {map}
  </>

  const promo = card.promoTitle && <div className="cv-promo">
    <div><h4>{card.promoTitle}</h4><a {...ctaProps}>{card.promoButton || 'Contact Now'} <F.FaArrowRight /></a></div>
    <Icon name={t.brandIcon} className="cv-promo-ic" />
  </div>

  // shops get a store-like product page; service businesses get the list below
  const servicesTab = isProducts ? <>
    <Shop banner={promo} items={services} cart={shop.cart} wish={shop.wish} onAdd={addToCart} onQty={setQty} onWish={toggleWish} onOpen={openItem} onCart={() => go('cart')} />
  </> : <>
    <div className="sv-head">
      <span className="sv-head-ic"><Icon name={isProducts ? 'store' : t.brandIcon} /></span>
      <div><h2>{offerLabel}</h2><p>What we do and how it helps you · tap a service for details</p></div>
    </div>
    <div className="sv-list">
      {services.map((s, i) => <button key={i} className="sv-item" onClick={() => openItem(i)}>
        {thumb(s, itemImg(s) ? 'sv-img' : 'sv-ic')}
        <b>{s.title}</b>
        {s.desc && <small>{s.desc}</small>}
        <span className="sv-foot">{s.price ? <em>{fmtPrice(s.price)}{s.unit && <i> {s.unit}</i>}</em> : <span />}<F.FaChevronRight /></span>
      </button>)}
    </div>
    {promo}
    {map}
    <button className="cv-strong" onClick={share}><F.FaShareNodes /> Share Card</button>
  </>

  // one service / product: only information about this item, so the customer can see quickly
  // whether it solves their problem (business details are on the other pages of the card)
  function itemPage() {
    const s = services[view.item]
    if (!s) return <p className="cv-muted">This {noun} is no longer listed.</p>
    const price = fmtPrice(s.price)
    let act = s.action || (isProducts ? 'whatsapp' : 'book')
    if (act === 'whatsapp' && !L.wa) act = 'enquire'
    if (act === 'call' && !card.phone) act = 'enquire'
    const waText = MSG.item(brand, s.title, price && `${price}${s.unit ? ' ' + s.unit : ''}`, isProducts)
    const ACTS = {
      book: [F.FaCalendarCheck, 'Book Appointment', formLink('booking', { service: s.title })],
      whatsapp: [F.FaWhatsapp, isProducts ? 'Order on WhatsApp' : 'Ask on WhatsApp', { href: waUrl(L.wa, waText), ...NEW_TAB }],
      call: [F.FaPhone, 'Call Now', callProps],
      enquire: [F.FaEnvelope, 'Send Enquiry', formLink('message', { message: `I want to know about "${s.title}".` })],
    }
    const [AI, aLabel, aProps] = ACTS[act]
    const off = isProducts ? offPct(s) : 0
    const helps = isProducts ? [] : s.helps || []
    const liked = shop.wish.includes(s.title), inCart = shop.cart[s.title] || 0
    return <>
      <div className="it-hero">
        {thumb(s, itemImg(s) ? 'it-img' : 'it-ic')}
        <span className="it-kind">{isProducts ? <><F.FaBagShopping /> Product</> : <><F.FaBriefcase /> Service</>}</span>
      </div>
      <div className="it-head">
        <h2 className="it-title">{s.title}</h2>
        <p className="it-by">{isProducts ? 'Sold by' : 'By'} <b>{brand}</b>{card.verified && <F.FaCircleCheck />}</p>
        {(price || s.duration) && <div className="it-tags">
          {price && <p className="it-price">{price}{s.unit && <small> {s.unit}</small>}
            {off > 0 && <><s>{rupees(priceNum(s.mrp))}</s><em>{off}% off</em></>}</p>}
          {s.duration && <p className="it-time"><F.FaClock /> {s.duration}</p>}
        </div>}
        {s.stock === 'out' && <p className="it-out">Currently out of stock</p>}
      </div>
      {s.desc && <section className="ab-card">{isProducts && <h4><F.FaCircleInfo /> About this {noun}</h4>}<p>{s.desc}</p></section>}
      {helps.length > 0 && <section className="ab-card it-helps"><h4><F.FaHandHoldingHeart /> How it helps you</h4>
        <ul className="it-points">{helps.map((p, i) => <li key={i}><F.FaThumbsUp /> {p}</li>)}</ul></section>}
      {s.points?.length > 0 && <section className="ab-card"><h4><F.FaListCheck /> {isProducts ? 'Highlights' : 'What you get'}</h4>
        <ul className="it-points">{s.points.map((p, i) => <li key={i}><F.FaCircleCheck /> {p}</li>)}</ul></section>}
      {isProducts ? <div className="it-bar">
        <button className={`it-heart ${liked ? 'on' : ''}`} onClick={() => toggleWish(s.title)} aria-label={liked ? 'Remove from wishlist' : 'Add to wishlist'}>{liked ? <F.FaHeart /> : <F.FaRegHeart />}</button>
        {s.stock === 'out' ? <span className="cv-cta it-go it-dis">Out of stock</span> : <>
          <button className="cv-cta it-go it-cartbtn" onClick={() => inCart ? go('cart') : addToCart(s.title)}><F.FaCartShopping /> {inCart ? `View Cart (${inCart})` : 'Add to Cart'}</button>
          <a className={`cv-cta it-go ${act === 'whatsapp' ? 'is-wa' : ''}`} {...aProps}><AI /> {act === 'whatsapp' ? 'Buy Now' : aLabel}</a>
        </>}
      </div> : <div className="it-bar">
        <a className={`cv-cta it-go ${act === 'whatsapp' ? 'is-wa' : ''}`} {...aProps}><AI /> {aLabel}</a>
        {act !== 'whatsapp' && L.wa && <a className="it-wa" href={waUrl(L.wa, waText)} {...NEW_TAB} aria-label="Ask on WhatsApp"><F.FaWhatsapp /></a>}
      </div>}
    </>
  }

  const contactTab = <>
    <h3 className="cv-h"><F.FaAddressBook /> Contact</h3>
    <div className="cv-list">
      {card.phone && <a {...callProps}><F.FaPhone /><span><small>Phone</small>{card.phone}</span></a>}
      {L.wa && <a href={waUrl(L.wa, MSG.chat(brand))} {...NEW_TAB}><F.FaWhatsapp /><span><small>WhatsApp</small>Chat with us</span></a>}
      {card.email && <a {...formLink('message')}><F.FaEnvelope /><span><small>Email</small>{card.email}</span></a>}
      {card.website && <a href={card.website} {...ext(card.website)}><F.FaGlobe /><span><small>Website</small>{card.website.replace(/^https?:\/\//, '')}</span></a>}
      {card.address && <a href={L.map} {...ext(L.map)}><F.FaLocationDot /><span><small>Address</small>{card.address}</span></a>}
    </div>
    <a className="cv-cta" {...ctaProps}><CtaIcon /> {ctaLabel}</a>
    {vcf && <a className="cv-strong" href={vcf}><F.FaUserPlus /> Save Contact</a>}
    <div className="cv-qr"><Qr text={shareUrl} size={150} /><small>Scan to open this card</small></div>
    <button className="cv-strong" onClick={share}><F.FaShareNodes /> Share Card</button>
    {!preview && inst.canInstall && <button className="cv-ghost" onClick={install}><F.FaMobileScreen /> Add to Home Screen</button>}
    {!preview && <MyRequests slug={card.slug} types={['order', 'booking', 'callback', 'message']} title="My requests" refresh={sentTick} />}
  </>

  const navItems = [['home', F.FaHouse, 'Home'], ['about', F.FaUser, 'About', !!card.about],
    ['services', isProducts ? F.FaBagShopping : F.FaBriefcase, isProducts ? 'Products' : 'Services', services.length > 0],
    ['reviews', F.FaStar, 'Reviews'], ['contact', F.FaHeadset, 'Contact']].filter(n => n[3] !== false)

  return (
    <div className={`cv m-${t.mode}`} style={themeVars(card)} {...guard}>
      {(tab === 'item' || tab === 'form' || tab === 'cart') && pageBar(tab === 'form' ? FORMS[view.form].title(card) : tab === 'cart' ? `My Cart${cartCount ? ` (${cartCount})` : ''}` : services[view.item]?.title || offerLabel)}
      <div className="cv-body" ref={body}>
        {tab === 'home' && <div className="cv-fit" ref={fit}>{home}</div>}
        {tab !== 'home' && <div key={`${tab}-${view.item ?? ''}-${view.form ?? ''}`} className={`cv-pad ${tab === 'item' || tab === 'cart' ? 'it-page' : ''}`}>
          {tab === 'about' && aboutTab}
          {tab === 'services' && servicesTab}
          {tab === 'item' && itemPage()}
          {tab === 'cart' && <Cart items={services} cart={shop.cart} onQty={setQty} onOpen={openItem} waLink={L.wa} brand={brand}
            onOrderForm={summary => open({ form: 'order', preset: { items: summary } })} onShop={() => go('services')} />}
          {tab === 'cart' && !preview && <MyRequests slug={card.slug} types={['order']} title="My orders" refresh={sentTick} />}
          {tab === 'form' && <EnquiryForm key={view.form} type={view.form} card={card} preview={preview} preset={view.preset} onClose={back}
            onSent={() => { setSentTick(n => n + 1); if (view.form === 'order') setShop(v => ({ ...v, cart: {} })) }} />}
          {tab === 'form' && !preview && <MyRequests slug={card.slug} types={[view.form]} refresh={sentTick}
            title={{ order: 'My orders', booking: 'My appointments', callback: 'My call back requests', message: 'My messages' }[view.form]} />}
          {tab === 'reviews' && <Testimonials card={card.slug} preview={preview || !card.slug} />}
          {tab === 'contact' && contactTab}
        </div>}
      </div>

      {!preview && inst.canInstall && !hideBar && popReady && !sheet && tab === 'home' && <div className="cv-pop-bg" onClick={closeBar}>
        <div className="cv-pop" role="dialog" aria-modal="true" aria-label="Install app" onClick={e => e.stopPropagation()}>
          <button className="cv-pop-x" onClick={closeBar} aria-label="Close"><F.FaXmark /></button>
          <div className="cv-pop-ic">{logo || photo ? <img src={logo || photo} alt="" /> : <Icon name={t.brandIcon} />}</div>
          <h3>Save {brand} on your phone</h3>
          <p>Add this card to your home screen and open it anytime like an app.</p>
          <ul>
            <li><F.FaCircleCheck /> One tap to call or WhatsApp</li>
            <li><F.FaCircleCheck /> Always up to date, works offline</li>
            <li><F.FaCircleCheck /> No app store, no download size</li>
          </ul>
          <button className="cv-pop-go" onClick={() => { closeBar(); install() }}><F.FaDownload /> Install App</button>
          <button className="cv-pop-later" onClick={closeBar}>Not now</button>
        </div>
      </div>}

      {TABS.includes(tab) && tab !== 'home' && tab !== 'cart' && <nav className="cv-nav">
        {navItems.map(([k, I, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => go(k)}><I /><span>{l}</span></button>)}
      </nav>}

      {sheet && <div className="cv-pop-bg" onClick={() => setSheet(null)}>
        <div className="cv-pop" role="dialog" aria-modal="true" onClick={e => e.stopPropagation()}>
          <button className="cv-pop-x" onClick={() => setSheet(null)} aria-label="Close"><F.FaXmark /></button>
          {sheet === 'call' && <>
            <div className="cv-pop-ic"><F.FaPhone /></div>
            <h3>Call {brand}</h3>
            <p className="cv-pop-num">{card.phone}</p>
            <div className="cv-pop-qr"><Qr text={L.tel} size={150} /><small>Scan with your phone camera to call</small></div>
            <button className="cv-pop-go" onClick={() => copy(card.phone)}><F.FaCopy /> Copy Number</button>
            <button className="cv-pop-later" onClick={() => open({ form: 'callback' })}><F.FaPhoneVolume /> Request a call back instead</button>
          </>}
          {sheet === 'ios' && <>
            <div className="cv-pop-ic"><F.FaMobileScreen /></div>
            <h3>Add to Home Screen</h3>
            <ol className="cv-pop-steps"><li>Tap the <b>Share</b> button <F.FaArrowUpFromBracket /> in Safari</li><li>Choose <b>Add to Home Screen</b></li><li>Tap <b>Add</b> - done! Open it anytime like an app.</li></ol>
            <button className="cv-pop-go" onClick={() => setSheet(null)}>Got it</button>
          </>}
        </div>
      </div>}

      {toast && <div className={`cv-toast ${tab !== 'home' ? 'above-bar' : ''}`} role="status"><F.FaCircleCheck /><span>{toast.m}</span>
        {toast.action === 'cart' && tab !== 'cart' && <button onClick={() => { setToast(''); go('cart') }}>View Cart</button>}</div>}
    </div>
  )
}

