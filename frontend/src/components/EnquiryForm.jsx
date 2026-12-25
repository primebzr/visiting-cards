import { useState } from 'react'
import * as F from 'react-icons/fa6'
import { api } from '../api'
import { rememberRequest } from './MyRequests'
import { useDraft } from '../draft'
import Pick, { DatePick } from './Pick'

// The form page a card button opens: booking an appointment, sending a message, asking for a call back, or placing a shop order.
// `preset` pre-fills fields, e.g. { service } from a service page or { items } (the cart summary) for an order.
export const FORMS = {
  booking: { icon: F.FaCalendarCheck, title: c => c.ctaLabel?.replace(/\s+now$/i, '') || 'Book an Appointment', sub: 'Choose a day and time - we will confirm on your mobile.', btn: 'Confirm Booking' },
  message: { icon: F.FaEnvelope, title: () => 'Send a Message', sub: 'Write your question - we will reply soon.', btn: 'Send Message' },
  callback: { icon: F.FaPhoneVolume, title: () => 'Request a Call Back', sub: 'Leave your number - we will call you.', btn: 'Request Call Back' },
  order: { icon: F.FaCartShopping, title: () => 'Place Order', sub: 'We will confirm the price and delivery on your mobile.', btn: 'Place Order' },
}
const TIMES = ['Morning (9 - 12)', 'Afternoon (12 - 4)', 'Evening (4 - 8)']
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10)

export default function EnquiryForm({ type, card, preview, preset = {}, onClose, onSent }) {
  const cfg = FORMS[type]
  const services = (card.services || []).map(s => s.title)
  // kept as a draft on this phone until sent (not in the admin preview); `preset` (service, cart items) always wins
  const [f, setF, clearDraft] = useDraft(preview ? null : `enq:${card.slug}:${type}`, { name: '', phone: '', email: '', service: '', date: '', time: '', message: '' }, preset)
  const [state, setState] = useState({ busy: false, err: '', done: false })
  const set = k => e => setF({ ...f, [k]: e.target.value })

  async function send(e) {
    e.preventDefault()
    if (preview) return setState({ err: 'This is a preview - the form works on the live card.' })
    setState({ busy: true, err: '' })
    const fd = new FormData()
    Object.entries({ ...f, type, slug: card.slug }).forEach(([k, v]) => fd.append(k, v))
    try { const r = await api.post('enquiry', fd); rememberRequest(card.slug, r.id, r.token); clearDraft(); setState({ done: true }); onSent?.() } catch (x) { setState({ err: x.message }) }
  }

  const I = cfg.icon
  if (state.done) return <div className="cf-done">
    <span className="cv-pop-ic"><F.FaCircleCheck /></span>
    <h3>{{ booking: 'Booking request sent!', callback: 'We will call you soon!', order: 'Order placed!' }[type] || 'Message sent!'}</h3>
    <p>Thank you {f.name.split(' ')[0]}. {card.business || card.name} will contact you on <b>{f.phone}</b>. You can see its status below.</p>
    <button className="cv-pop-go" onClick={onClose}>Back to card</button>
  </div>

  return (
    <form className="cf" onSubmit={send}>
      <div className="cf-head"><span className="cf-ic"><I /></span><div>{preset.service && <b className="cf-for">{preset.service}</b>}<p>{cfg.sub}</p></div></div>
      <label><span>Your name *</span><input required maxLength={80} autoComplete="name" value={f.name} onChange={set('name')} /></label>
      <label><span>Mobile number *</span><input required type="tel" autoComplete="tel" placeholder="+91 98765 43210" value={f.phone} onChange={set('phone')} /></label>
      {<label><span>{type === 'message' ? 'Email (optional)' : 'Email (optional - get a copy)'}</span><input type="email" autoComplete="email" value={f.email} onChange={set('email')} /></label>}
      {type === 'booking' && <>
        {services.length > 0 && <label><span>{card.offerType === 'products' ? 'Product' : 'Service'}</span>
          <Pick value={f.service} title={`Choose a ${card.offerType === 'products' ? 'product' : 'service'}`} onChange={v => setF({ ...f, service: v })} options={[['', `Select a ${card.offerType === 'products' ? 'product' : 'service'}`], ...services.map(s => [s, s])]} /></label>}
        <div className="cf-row">
          <label><span>Date *</span><DatePick required min={today()} value={f.date} onChange={v => setF({ ...f, date: v })} /></label>
          <label><span>Time</span><Pick value={f.time} title="Time" onChange={v => setF({ ...f, time: v })} options={[['', 'Any time'], ...TIMES.map(t => [t, t])]} /></label>
        </div>
      </>}
      {type === 'callback' && <label><span>Best time to call</span>
        <Pick value={f.time} title="Best time to call" onChange={v => setF({ ...f, time: v })} options={[['', 'Any time'], ...TIMES.map(t => [t, t])]} /></label>}
      {type === 'order' && (f.items ? <div className="cf-items"><b>Your order</b><pre>{f.items}</pre></div>
        : <div className="cf-err">Your cart is empty - add products first.</div>)}
      {type !== 'callback' && <label><span>{{ message: 'Your message *', order: 'Delivery address *' }[type] || 'Note (optional)'}</span>
        <textarea required={type === 'message' || type === 'order'} rows={3} maxLength={1000} value={f.message} onChange={set('message')} /></label>}
      {state.err && <div className="cf-err">{state.err}</div>}
      <button className="cv-pop-go" disabled={state.busy || (type === 'order' && !f.items)}>{state.busy ? 'Sending...' : <><I /> {cfg.btn}</>}</button>
    </form>
  )
}
