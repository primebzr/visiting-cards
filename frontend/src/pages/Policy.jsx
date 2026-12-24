import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import * as F from 'react-icons/fa6'
import { APP } from '../api'
import Brand from '../components/Brand'
import SiteFooter from '../components/SiteFooter'
import WhatsAppFab from '../components/WhatsAppFab'
import './landing.css'

const UPDATED = '12 December 2026'
const phone = APP.whatsapp ? '+' + APP.whatsapp.replace(/^(\d{2})(\d{5})(\d+)$/, '$1 $2 $3') : ''

// Privacy Policy, Terms & Conditions and Refund Policy (linked from the footer)
// page -> its SEO title (set in Admin -> SEO)
const KEYS = { 'privacy-policy': 'privacy', 'terms-and-conditions': 'terms', 'refund-policy': 'refund' }
const DOCS = {
  'privacy-policy': ['Privacy Policy', [
    ['Information we collect', 'When you create an account we collect your name, email, mobile number and password (stored encrypted). When you create a card we store the details you enter - photo, logo, business details, services, address and social links. Reviews you post include your name, rating, text and optional photo.'],
    ['How we use it', 'Your details are used to create, host and show your digital card, to print and deliver your NFC card, to contact you about your order and to provide support. We do not sell your personal information.'],
    ['What is public', 'Once your card is approved, the information on it is public: anyone with your link, QR code or NFC card can see it, and it may be shown on our website as a customer card. Do not add details you do not want to share.'],
    ['Cookies', 'We use a session cookie to keep you logged in and to protect forms. Your phone may also save your card for offline use when you add it to the home screen.'],
    ['Your choices', 'You can update your card details any time from your account. To delete your account or card, contact us and we will remove it.'],
    ['Security', 'We take reasonable steps to protect your data, but no online service is completely secure.'],
  ]],
  'terms-and-conditions': ['Terms & Conditions', [
    ['Using our service', `By creating an account or ordering a card from ${APP.siteName} you agree to these terms. You must give correct information and keep your password safe.`],
    ['Your content', 'You are responsible for the details, photos and logos on your card and must have the right to use them. Cards with false, illegal or offensive content will not be approved and may be removed.'],
    ['Approval', 'Every card is checked before it goes live. We may ask for changes or decline a card.'],
    ['Physical cards', 'NFC cards and stands are printed with the design of your digital card. Colours and finish may vary slightly from what you see on screen. NFC tap works on most smartphones; the QR code works on every phone with a camera.'],
    ['Service availability', 'We aim to keep cards online at all times but do not guarantee uninterrupted service. We may update features of the service.'],
    ['Changes', 'We may update these terms. The latest version is always on this page.'],
  ]],
  'refund-policy': ['Refund Policy', [
    ['Digital card', 'Once your digital card is approved and live, the setup is complete and is not refundable.'],
    ['Physical cards and stands', 'Cards and stands are printed specially for you, so they cannot be returned or refunded once printed.'],
    ['Damaged or wrong items', 'If your card arrives damaged, the NFC chip does not work, or there is a printing mistake from our side, tell us within 7 days of delivery with photos and we will replace it free of cost.'],
    ['Cancellation', 'You can cancel an order for a full refund before printing starts. After printing starts the order cannot be cancelled.'],
    ['How refunds are paid', 'Approved refunds are paid to the original payment method within 7 working days.'],
  ]],
}

export default function Policy() {
  const { pathname } = useLocation()
  const doc = DOCS[pathname.replace(/^\/|\/$/g, '')] || DOCS['privacy-policy']
  useEffect(() => { window.scrollTo(0, 0); document.title = APP.titles?.[KEYS[pathname.replace(/^/|/$/g, '')]] || `${doc[0]} - ${APP.siteName}` }, [doc, pathname])
  return (
    <div className="site lp">
      <header className="s-nav"><div className="wrap"><Brand /><Link className="btn sm light" to="/"><F.FaArrowLeft /> Home</Link></div></header>
      <main className="wrap policy">
        <span className="kicker">Legal</span>
        <h1 className="s-title left">{doc[0]}</h1>
        <p className="policy-date">Last updated: {UPDATED}</p>
        {doc[1].map(([h, p]) => <section key={h}><h2>{h}</h2><p>{p}</p></section>)}
        <section><h2>Contact us</h2><p>Questions? Message or call us on WhatsApp{phone && <> at <b>{phone}</b></>}.</p></section>
      </main>
      <SiteFooter />
      <WhatsAppFab />
    </div>
  )
}
