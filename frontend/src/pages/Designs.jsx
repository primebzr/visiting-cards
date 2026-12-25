import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import * as F from 'react-icons/fa6'
import { APP, api } from '../api'
import { emptyCard } from '../themes'
import SiteHeader from '../components/SiteHeader'
import SiteFooter from '../components/SiteFooter'
import WhatsAppFab from '../components/WhatsAppFab'
import { Item } from '../components/CustomerCards'
import './landing.css'

// /customers - "Card Designs": every approved customer card, shown like on the home page
// (digital card in a phone + the printed PVC card). Tap any one to open the live card. Loads 8 at a time while scrolling.
export default function Designs() {
  const [s, setS] = useState({ cards: [], page: 0, more: true, total: 0, done: false, err: false })
  const busy = useRef(false)
  const end = useRef()
  useEffect(() => { document.title = APP.titles?.customers || `Card Designs - ${APP.siteName}` }, [])

  const load = () => {
    if (busy.current || !s.more) return
    busy.current = true
    const p = s.page + 1
    api.get('showcase', { p })
      .then(d => setS(v => ({ ...v, page: p, more: d.more, total: d.total, done: true,
        cards: [...v.cards, ...d.cards.map(c => ({ ...emptyCard(c.theme), ...c }))] })))
      .catch(() => setS(v => ({ ...v, more: false, done: true, err: true })))
      .finally(() => { busy.current = false })
  }
  // load the next 8 when the end of the list comes near the screen
  useEffect(() => {
    if (!end.current) return
    const io = new IntersectionObserver(([e]) => e.isIntersecting && load(), { rootMargin: '600px' })
    io.observe(end.current)
    return () => io.disconnect()
  })
  useEffect(() => { load() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="site lp designs">
      <SiteHeader />
      <main>
        <section className="s-sec first"><div className="wrap">
          <nav className="d-crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link> <F.FaChevronRight /> <span>Card designs</span></nav>
          <span className="kicker">Real customer cards</span>
          <h1 className="s-title left">Card Designs</h1>
          <p className="s-sub left">The printed NFC card and the digital card it opens, for each of our customers. Tap any card to open it live.
            {s.total > 0 && <> <b className="s-count">{s.total.toLocaleString('en-IN')} {s.total === 1 ? 'customer' : 'customers'}</b></>}</p>

          {!s.done ? <div className="spinner" />
            : !s.cards.length ? <p className="d-empty">{s.err ? 'Could not load the cards. Please try again.' : 'No customer cards yet.'}</p>
            : <div className="d-grid">{s.cards.map(c => <Item key={c.slug} c={c} />)}</div>}
          {s.more && s.done && <div ref={end} className="d-more"><div className="spinner" /></div>}
        </div></section>

        <section className="s-sec"><div className="wrap">
          <div className="d-cta">
            <div><b>Want a card like these?</b><p>Fill in your details in about 1 minute - we design your card and send it to you.</p></div>
            <Link className="btn" to="/create-my-card"><F.FaIdCard /> Create My Card</Link>
          </div>
        </div></section>
      </main>
      <SiteFooter />
      <WhatsAppFab />
    </div>
  )
}
