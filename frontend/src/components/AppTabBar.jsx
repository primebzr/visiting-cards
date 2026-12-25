import { Link, useLocation } from 'react-router-dom'
import * as F from 'react-icons/fa6'
import { APP } from '../api'
import { MSG, waUrl } from '../messages'

// Phone-only bottom bar, like an app: Home, Designs, Create (big gold button), Blog, WhatsApp.
// The same bar is printed by the server pages (siteTabBar() in api/site.php).
export default function AppTabBar() {
  const p = useLocation().pathname.replace(/^\/|\/$/g, '')
  return (
    <nav className="tabbar" aria-label="Quick menu">
      <Link to="/" className={p === '' ? 'on' : ''} aria-current={p === '' ? 'page' : undefined}><F.FaHouse /><span>Home</span></Link>
      <a href={`${APP.base}customers`}><F.FaIdCard /><span>Designs</span></a>
      <Link to="/create-my-card" className={`tb-main ${p === 'create-my-card' ? 'on' : ''}`}><i><F.FaPlus /></i><span>Create</span></Link>
      <a href={`${APP.base}blog`}><F.FaNewspaper /><span>Blog</span></a>
      {APP.whatsapp
        ? <a className="tb-wa" href={waUrl(APP.whatsapp, MSG.siteHello())} target="_blank" rel="noopener"><F.FaWhatsapp /><span>WhatsApp</span></a>
        : <a href={`${APP.base}contact-us`}><F.FaHeadset /><span>Contact</span></a>}
    </nav>
  )
}
