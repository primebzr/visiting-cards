import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import * as F from 'react-icons/fa6'
import { APP, api } from '../api'
import { emptyCard } from '../themes'
import SiteHeader from '../components/SiteHeader'
import SiteFooter from '../components/SiteFooter'
import WhatsAppFab from '../components/WhatsAppFab'
import { Item } from '../components/CustomerCards'
import './landing.css'

// /customers - "Card Designs": every approved customer card, shown like on the home page
// (digital card in a phone + the printed PVC card). Tap any one to open the live card. 12 per page, page number in the link (?p=2).
const PER = 12
export default function Designs() {
  const [q, setQ] = useSearchParams()
  const page = Math.max(1, parseInt(q.get('p'), 10) || 1)
  const [s, setS] = useState({ cards: [], designs: 0, more: false, done: false, err: false })
  useEffect(() => { document.title = APP.titles?.customers || `Card Designs - ${APP.siteName}` }, [])
  useEffect(() => {
    let live = true
    setS(v => ({ ...v, done: false }))
    api.get('showcase', { p: page, n: PER })
      .then(d => live && setS({ cards: d.cards.map(c => ({ ...emptyCard(c.theme), ...c })), designs: d.designs || 0, more: d.more, done: true, err: false }))
      .catch(() => live && setS({ cards: [], designs: 0, more: false, done: true, err: true }))
    return () => { live = false }
  }, [page])
  const pages = Math.max(1, Math.ceil(s.designs / PER))
  const go = n => { setQ(n > 1 ? { p: String(n) } : {}); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  // page numbers: first, last and two around the current one
  const nums = [...new Set([1, page - 2, page - 1, page, page + 1, page + 2, pages])].filter(n => n >= 1 && n <= pages).sort((a, b) => a - b)

  return (
    <div className="site lp designs">
      <SiteHeader />
      <main>
        <section className="s-sec first"><div className="wrap">
          <nav className="d-crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link> <F.FaChevronRight /> <span>Card designs</span></nav>
          <span className="kicker">Real customer cards</span>
          <h1 className="s-title left">Card Designs</h1>
          <p className="s-sub left">The printed NFC card and the digital card it opens, for each of our customers. Tap any card to open it live.
            {s.designs > 1 && <> <b className="s-count">{s.designs.toLocaleString('en-IN')} card designs</b></>}</p>

          {!s.done ? <div className="spinner" />
            : !s.cards.length ? <p className="d-empty">{s.err ? 'Could not load the cards. Please try again.' : 'No customer cards yet.'}</p>
            : <div className="d-grid">{s.cards.map(c => <Item key={c.slug} c={c} />)}</div>}
          {s.done && pages > 1 && <nav className="d-pages" aria-label="Pages">
            <button disabled={page <= 1} onClick={() => go(page - 1)}><F.FaChevronLeft /> Previous</button>
            <span className="d-nums">{nums.map((n, i) => <span key={n}>{i > 0 && n - nums[i - 1] > 1 && <i>…</i>}
              <button className={n === page ? 'on' : ''} aria-current={n === page ? 'page' : undefined} onClick={() => go(n)}>{n}</button></span>)}</span>
            <button disabled={page >= pages} onClick={() => go(page + 1)}>Next <F.FaChevronRight /></button>
          </nav>}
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
