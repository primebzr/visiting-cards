import { Link } from 'react-router-dom'
import { APP } from '../api'

// Tip-Top-NFC emblem + gold name (same as the main tip-top-nfc site header)
export default function Brand() {
  return (
    <Link to="/" className="brand">
      <img src="brand/emblem-sm.png" width="36" height="36" alt="" className="brand-emb" />
      <span className="gold-text">{APP.siteName}</span>
    </Link>
  )
}
