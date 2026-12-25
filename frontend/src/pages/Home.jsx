import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import * as F from 'react-icons/fa6'
import { APP, api, uploadUrl } from '../api'
import CustomerCards from '../components/CustomerCards'
import useReveal from '../components/useReveal'
import Testimonials from '../components/Testimonials'
import WhatsAppFab from '../components/WhatsAppFab'
import SiteHeader from '../components/SiteHeader'
import SiteFooter from '../components/SiteFooter'
import './landing.css'

// questions and answers are edited in Admin -> SEO (also sent to Google as FAQ data)
const FAQ = APP.faq || [
  ['What is an NFC digital card?', 'A visiting card with a tiny chip inside. When someone taps it on their phone, your digital card opens. Every card also has a QR code for phones without NFC.'],
  ['Do my customers need an app?', 'No. Your card opens in the phone’s browser. They can also save it on their home screen like an app.'],
  ['Can I change my details later?', 'Yes - message us on WhatsApp and we update your photo, services, offers or contact details. The physical card never needs to change.'],
  ['What does the physical card look like?', 'A premium PVC card in visiting card size with your logo, details, QR code and an NFC chip - the same design as your digital card.'],
  ['How do I get started?', 'Tap "Create My Card" and send us your basic details on WhatsApp. We set up your card and send you a link to add your photo, services and contact details. Once approved, your card goes live and we deliver your NFC card.'],
]

export default function Home() {
  const nav = useNavigate()
  useReveal()
  useEffect(() => { if (APP.titles?.home) document.title = APP.titles.home }, [])


  return (
    <div className="site lp">
      <SiteHeader />

      <section className="s-hero"><div className="wrap s-hero-in">
        <span className="kicker">NFC &amp; QR digital visiting cards</span>
        <h1 className="s-hero-h">{APP.h1 || 'Smart NFC & QR Digital Visiting Cards'}</h1>
        <p className="s-hero-p">One tap on your card opens your business on any phone: call, WhatsApp, location, services and reviews. No app needed.</p>
        <div className="s-hero-acts">
          <button className="btn big" onClick={() => nav('/create-my-card')}><F.FaIdCard /> Create My Card</button>
          {/* the page has <base href=".../dist/">, so a bare "#designs" link would open /dist/ (403): scroll in place instead */}
          <a className="btn big light" href={`${APP.base}#designs`} onClick={e => { const el = document.getElementById('designs'); if (el) { e.preventDefault(); el.scrollIntoView({ behavior: 'smooth' }) } }}><F.FaEye /> See live cards</a>
        </div>
        <ul className="s-hero-pts">
          <li><F.FaMobileScreen /> Works on every smartphone</li>
          <li><F.FaQrcode /> NFC chip + QR code</li>
          <li><F.FaPenToSquare /> Update details anytime</li>
        </ul>
      </div></section>

      <CustomerCards />

      <section id="how" className="s-sec"><div className="wrap">
        <span className="kicker center-k">Simple process</span>
        <h2 className="s-title">How it works</h2>
        <div className="s-steps">
          {[[F.FaWhatsapp, 'Send your details', 'Tap "Create My Card" and send us your basic details on WhatsApp.'],
            [F.FaIdCard, 'Get your card', 'We set up your card, you add your photo and services, and it goes live with an NFC card.'],
            [F.FaMobileScreen, 'Customers tap & save', 'One tap opens your card. They can call, WhatsApp or save it.']]
            .map(([I, t, d], i) => <div key={t}><span className="s-step-ic"><I /><i>{i + 1}</i></span><b>{t}</b><p>{d}</p></div>)}
        </div>
      </div></section>

      <section id="about" className="s-sec alt"><div className="wrap s-about">
        <div>
          <span className="kicker">About us</span>
          <h2 className="s-title left">Smart cards for local businesses</h2>
          <p className="s-text">{APP.siteName} makes NFC and QR digital visiting cards for shops, clinics, professionals and service businesses. One tap on your card gives customers your phone, WhatsApp, location, services and reviews - and they can save it on their phone like an app.</p>
          <ul className="s-points">
            <li><F.FaCircleCheck /> No app download for your customers</li>
            <li><F.FaCircleCheck /> Update your details anytime</li>
            <li><F.FaCircleCheck /> Works on every smartphone</li>
            <li><F.FaCircleCheck /> Premium PVC card with QR code and NFC chip</li>
          </ul>
        </div>
        <div>
          <span className="kicker">FAQ</span>
          <h2 className="s-title left">Questions people ask</h2>
          {FAQ.map(([q, a], i) => <details key={q} className="faq" open={i === 0}><summary>{q}<span aria-hidden>+</span></summary><p>{a}</p></details>)}
        </div>
      </div></section>

      <Testimonials limit={2} />

      <FromBlog />

      <SiteFooter />

      <WhatsAppFab />
    </div>
  )
}

// latest blog posts (the blog itself is a plain server page at /blog)
function FromBlog() {
  const [posts, setPosts] = useState([])
  useEffect(() => { api.get('posts', { n: 3 }).then(r => setPosts(r.items)).catch(() => {}) }, [])
  if (!posts.length) return null
  return <section id="blog" className="s-sec alt"><div className="wrap">
    <span className="kicker center-k">From our blog</span>
    <h2 className="s-title">Tips for your business</h2>
    <div className="s-blog">
      {posts.map(p => <a key={p.slug} className="s-post" href={`${APP.base}blog/${p.slug}`}>
        {p.cover ? <img src={uploadUrl(p.cover)} alt="" loading="lazy" /> : <span className="s-post-ph"><img src="brand/emblem-md.webp" alt="" loading="lazy" /></span>}
        <span>{p.category && <em>{p.category}</em>}<b>{p.title}</b><small>{p.excerpt}</small></span>
      </a>)}
    </div>
    <p className="center"><a className="btn light" href={`${APP.base}blog`}>Read all posts</a></p>
  </div></section>
}
