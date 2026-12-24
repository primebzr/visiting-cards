import { useState } from 'react'
import * as F from 'react-icons/fa6'
import { api } from '../api'
import { MSG, waUrl } from '../messages'

// Admin: get the private link for a card and send it to the owner on WhatsApp, so they fill in their own details
export default function OwnerLink({ id, name, className = 'btn xs light' }) {
  const [d, setD] = useState(null)
  const [msg, setMsg] = useState('')
  async function open() {
    try { setD(await api.post('invite', { id })) } catch (x) { setMsg(x.message) }
  }
  if (!id) return null
  const text = MSG.ownerInvite(name, d?.link)
  const wa = d && waUrl(d.phone && d.phone.length >= 10 ? (d.phone.length === 10 ? '91' + d.phone : d.phone) : '', text)
  return <>
    <button type="button" className={className} onClick={open} title="Send the owner a link to fill in their details"><F.FaShareFromSquare /> Owner link</button>
    {msg && <span className="hint">{msg}</span>}
    {d && <div className="cv-pop-bg ol-bg" onClick={() => setD(null)}>
      <div className="cv-pop ol" role="dialog" aria-label="Owner link" onClick={e => e.stopPropagation()}>
        <button type="button" className="cv-pop-x" onClick={() => setD(null)} aria-label="Close"><F.FaXmark /></button>
        <div className="cv-pop-ic"><F.FaLink /></div>
        <h3>Link for the owner</h3>
        <p>The owner opens this link, fills in their details and submits. The design and business type stay as you set them. Then you approve the card to make it live.</p>
        <input className="ol-link" readOnly value={d.link} onFocus={e => e.target.select()} />
        <a className="cv-pop-go ol-wa" href={wa} target="_blank" rel="noopener"><F.FaWhatsapp /> Send on WhatsApp</a>
        <button type="button" className="cv-pop-later" onClick={() => navigator.clipboard?.writeText(d.link).then(() => setMsg('Link copied'))}><F.FaCopy /> Copy link</button>
      </div>
    </div>}
  </>
}
