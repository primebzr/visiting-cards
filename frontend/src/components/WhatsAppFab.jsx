import { FaWhatsapp } from 'react-icons/fa6'
import { APP } from '../api'
import { MSG, waUrl } from '../messages'

// Floating "chat with us" button for the site owner's WhatsApp (SITE_WHATSAPP in api/config.php)
export default function WhatsAppFab({ text = MSG.siteHello() }) {
  if (!APP.whatsapp) return null
  return (
    <a className="wa-fab" href={waUrl(APP.whatsapp, text)} target="_blank" rel="noopener" aria-label="Chat with us on WhatsApp">
      <FaWhatsapp />
      <span className="wa-tip">Chat with us</span>
    </a>
  )
}
