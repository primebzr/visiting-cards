import { Link } from 'react-router-dom'
import * as F from 'react-icons/fa6'
import { APP } from '../api'
import Brand from './Brand'
import AppTabBar from './AppTabBar'

const SOCIAL = [['instagram', F.FaInstagram], ['facebook', F.FaFacebookF], ['youtube', F.FaYoutube], ['linkedin', F.FaLinkedinIn]]
const phone = APP.whatsapp ? '+' + APP.whatsapp.replace(/^(\d{2})(\d{5})(\d+)$/, '$1 $2 $3') : ''

// Website footer: brand, quick links, legal pages, contact; social links come from Admin -> SEO -> Business info
export default function SiteFooter() {
  const social = SOCIAL.filter(([k]) => APP.social?.[k])
  return (<>
    <footer className="s-foot">
      <div className="wrap s-foot-in">
        <div className="s-foot-brand">
          <Brand />
          <p>Smart NFC &amp; QR digital visiting cards for shops, clinics, professionals and service businesses.</p>
          <Link className="btn sm" to="/create-my-card"><F.FaIdCard /> Create My Card</Link>
        </div>
        <nav aria-label="Explore">
          <b>Explore</b>
          <a href={`${APP.base}how-it-works`}>How it works</a>
          <a href={`${APP.base}customers`}>Card designs</a>
          <a href={`${APP.base}cards`}>All cards</a>
          <a href={`${APP.base}blog`}>Blog</a>
          <a href={`${APP.base}faq`}>FAQ</a>
        </nav>
        <nav aria-label="Company">
          <b>Company</b>
          <a href={`${APP.base}about-us`}>About us</a>
          <a href={`${APP.base}contact-us`}>Contact us</a>
          <Link to="/create-my-card">Create My Card</Link>
          <Link to="/payment">Payment</Link>
        </nav>
        <nav aria-label="Policies">
          <b>Policies</b>
          <a href={`${APP.base}privacy-policy`}>Privacy Policy</a>
          <a href={`${APP.base}terms-and-conditions`}>Terms &amp; Conditions</a>
          <a href={`${APP.base}refund-policy`}>Refund Policy</a>
        </nav>
        <div className="s-foot-contact">
          <b>Contact</b>
          {phone && <a href={`https://wa.me/${APP.whatsapp}`} target="_blank" rel="noopener"><F.FaWhatsapp /> {phone}</a>}
          {APP.email && <a href={`mailto:${APP.email}`}><F.FaEnvelope /> {APP.email}</a>}
          {social.length > 0 && <div className="s-social">
            {social.map(([k, I]) => <a key={k} href={APP.social[k]} aria-label={k}><I /></a>)}
          </div>}
        </div>
      </div>
      <div className="s-foot-bar"><div className="wrap">
        <span>© {new Date().getFullYear()} {APP.siteName}. All rights reserved.</span>
      </div></div>
    </footer>
    <AppTabBar />
  </>)
}
