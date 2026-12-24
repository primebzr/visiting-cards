import { useState } from 'react'
import * as F from 'react-icons/fa6'
import CardView from './CardView'
import NfcCard, { NfcBack } from './NfcCard'
import Phone from './Phone'

// Live preview beside a card form: the digital card in a phone, or the printed NFC card (one at a time so it fits)
export default function CardPreview({ card, url, stats }) {
  const [pv, setPv] = useState('phone')
  return <div className="pv">
    <div className="pv-tabs" role="tablist">
      <button type="button" role="tab" aria-selected={pv === 'phone'} className={pv === 'phone' ? 'on' : ''} onClick={() => setPv('phone')}><F.FaMobileScreen /> Digital card</button>
      <button type="button" role="tab" aria-selected={pv === 'nfc'} className={pv === 'nfc' ? 'on' : ''} onClick={() => setPv('nfc')}><F.FaIdCard /> Printed card</button>
    </div>
    {pv === 'phone' ? <div className="pv-phone"><Phone url={url}><CardView card={card} stats={stats} preview url={url} /></Phone></div>
      : <div className="pv-nfc"><NfcCard card={card} url={url} /><NfcBack /><p className="hint">Front and back of the PVC card with an NFC chip - made from the details above. Download it from Print card / QR.</p></div>}
  </div>
}
