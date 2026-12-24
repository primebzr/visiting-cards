import { useEffect, useState } from 'react'
import * as F from 'react-icons/fa6'
import { api } from '../api'

// Orders / bookings / messages a customer sent from a card. Customers have no account, so this phone keeps
// a private key for each request (localStorage) and only those requests are shown, with their latest status.
const keyOf = slug => `reqs:${slug}`
export function rememberRequest(slug, id, token) {
  try {
    const list = JSON.parse(localStorage.getItem(keyOf(slug)) || '[]').filter(k => !k.startsWith(id + '.'))
    localStorage.setItem(keyOf(slug), JSON.stringify([`${id}.${token}`, ...list].slice(0, 50)))
  } catch { /* storage blocked - nothing to remember */ }
}

// step names per request type: received -> confirmed -> done
const STEPS = {
  order: ['Order placed', 'Confirmed', 'Delivered'], booking: ['Requested', 'Confirmed', 'Completed'],
  callback: ['Requested', 'Confirmed', 'Called back'], message: ['Sent', 'Seen', 'Replied'],
}
const STEP_OF = { new: 0, confirmed: 1, done: 2 }
const ICON = { order: F.FaBagShopping, booking: F.FaCalendarCheck, callback: F.FaPhoneVolume, message: F.FaEnvelope }
const when = s => new Date(String(s).replace(' ', 'T')).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

export default function MyRequests({ slug, types, title, refresh = 0 }) {
  const [items, setItems] = useState(null)
  useEffect(() => {
    let keys = []
    try { keys = JSON.parse(localStorage.getItem(keyOf(slug)) || '[]') } catch { /* ignore */ }
    if (!slug || !keys.length) return setItems([])
    api.get('track', { slug, keys: keys.join(',') }).then(d => setItems(d.items)).catch(() => setItems([]))
  }, [slug, refresh])

  const list = (items || []).filter(r => types.includes(r.type))
  if (!list.length) return null
  return <section className="mr">
    <h3 className="cv-h"><F.FaClockRotateLeft /> {title} <span className="mr-n">{list.length}</span></h3>
    {list.map(r => {
      const steps = STEPS[r.type] || STEPS.message, I = ICON[r.type] || F.FaEnvelope, d = r.details
      const cancelled = r.status === 'cancelled', at = STEP_OF[r.status] ?? 0
      return <article key={r.id} className={`mr-item ${cancelled ? 'cancelled' : ''}`}>
        <div className="mr-top">
          <span className="mr-ic"><I /></span>
          <div><b>{r.type === 'order' ? `Order #${r.id}` : `${steps[0] === 'Sent' ? 'Message' : r.type === 'callback' ? 'Call back' : 'Appointment'} #${r.id}`}</b><small>{when(r.created)}</small></div>
          <span className={`mr-badge s-${cancelled ? 'cancelled' : r.status}`}>{cancelled ? 'Cancelled' : steps[at]}</span>
        </div>
        {!cancelled && <ol className="mr-steps">{steps.map((s, i) => <li key={s} className={i <= at ? 'on' : ''}><i>{i < at || at === 2 ? <F.FaCheck /> : i + 1}</i><span>{s}</span></li>)}</ol>}
        <div className="mr-det">
          {d.items && <pre>{d.items}</pre>}
          {(d.service || d.date || d.time) && <p><F.FaCalendarDays /> {[d.service, d.date, d.time].filter(Boolean).join(' · ')}</p>}
          {d.message && <p>{r.type === 'order' ? <><F.FaLocationDot /> {d.message}</> : <><F.FaComment /> {d.message}</>}</p>}
        </div>
      </article>
    })}
  </section>
}
