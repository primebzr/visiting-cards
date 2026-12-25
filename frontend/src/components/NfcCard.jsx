import * as F from 'react-icons/fa6'
import { Icon } from '../icons'
import { themeOf, themeVars } from '../themes'
import { img } from '../api'
import Qr from './Qr'
import { patternOf } from '../patterns'

// Front of the physical NFC / QR card (85.6 x 54 mm)
export default function NfcCard({ card, url }) {
  const t = themeOf(card)
  const logo = img(card, 'logo')
  const brand = card.business || card.name || 'Your Business'
  const sub = brand !== card.name ? card.name : card.qualification || card.title
  return (
    <div className={`nfc m-${t.mode}`} style={themeVars(card)}>
      {patternOf(card) !== 'none' && <i className={`pat p-${patternOf(card)}`} aria-hidden="true" />}{/* a drawing that fits the trade */}
      <Icon name={t.brandIcon} className="nfc-mark" aria-hidden="true" />{/* the business's own icon, faint in the background */}
      <div className="nfc-l">
        <div className="nfc-brand">
          <span className="nfc-logo">{logo ? <img src={logo} alt="" /> : <Icon name={t.brandIcon} />}</span>
          <div><b>{brand}</b>{sub && <small>{sub}</small>}</div>
        </div>
        {card.title && brand !== card.name && <div className="nfc-title">{card.title}</div>}
        {card.tagline && <em className="nfc-tag">{card.tagline}</em>}
        <ul>
          {card.address && <li><F.FaLocationDot /><span>{card.address}</span></li>}
          {card.phone && <li><F.FaPhone /><span>{card.phone}</span></li>}
          {card.email && <li><F.FaEnvelope /><span>{card.email}</span></li>}
          {/* only the company website is printed; the QR code and NFC chip open the digital card */}
          {card.website && <li><F.FaGlobe /><span>{card.website.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}</span></li>}
        </ul>
      </div>
      <div className="nfc-r">
        <F.FaWifi className="nfc-waves" />
        <Qr text={url || 'https://example.com'} size={100} className="nfc-qr" />
        <span className="nfc-tap">Tap Here</span>
      </div>
    </div>
  )
}

// Back of the physical card: only the Tip-Top-NFC logo in the centre (emblem + name + tagline, same for every card)
export function NfcBack() {
  return <div className="nfc nfc-back">
    <div className="nfc-back-in">
      <img src="brand/app-icon.png" alt="" />
      <b>Tip-Top-NFC</b>
      <small>One Tap. Endless Possibilities.</small>
    </div>
  </div>
}
