import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import * as F from 'react-icons/fa6'
import { APP, api } from '../api'
import { emptyCard, sampleFor, themeVars } from '../themes'
import CardView from './CardView'
import NfcCard from './NfcCard'
import Phone from './Phone'

// shown only until the first customer card is approved
const SAMPLE = { ...emptyCard('legal'), ...sampleFor('legal'), _blobs: { photo: 'demo/legal-photo.jpg' } }

// renders children only once the box comes near the screen (keeps the page light with hundreds of cards)
function useNearScreen() {
  const ref = useRef()
  const [near, setNear] = useState(false)
  useEffect(() => {
    if (near || !ref.current) return
    if (!('IntersectionObserver' in window)) return setNear(true)
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '300px' })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [near])
  return [ref, near]
}

// one customer: the digital card in a phone, and beside it their printed PVC card, name and an "Open card" button.
// The whole box is one link to the live card. No tilt or zoom on hover (moving layers make the card text blurry).
export function Item({ c }) {
  const [ref, near] = useNearScreen()
  const who = c.business || c.name
  const sub = [c.business && c.business !== c.name ? c.name : '', c.title].filter(Boolean).join(' · ')
  // the printed card always shows an email and a website: the customer's own, else demo ones made from the card's name
  const demo = (c.slug || 'yourbusiness').replace(/[^a-z0-9]/gi, '').toLowerCase()
  const pvc = { ...c, email: c.email || `info@${demo}.com`, website: c.website || `www.${demo}.com` }
  const inner = <>
    <div className="s-design-phone">{near ? <Phone url={c.url}><CardView card={c} preview /></Phone> : <div className="phone sk" />}</div>
    <div className="s-pvc">{near ? <NfcCard card={pvc} url={c.url} /> : <div className="nfc sk" />}</div>
    <div className="s-info">
      <b className="s-design-name">{who}</b>
      {sub && <small>{sub}</small>}
      {c.url && <span className="s-open">Open card <F.FaArrowRight /></span>}
    </div>
  </>
  return (
    <div ref={ref} className="s-design" style={themeVars(c)}>
      {c.url ? <a className="s-duo" href={c.url} aria-label={`Open ${who} card`}>{inner}</a> : <div className="s-duo">{inner}</div>}
    </div>
  )
}

// "Card Designs" slider: approved customer cards, loaded 8 at a time as the visitor scrolls along
export default function CustomerCards() {
  const [s, setS] = useState({ cards: [], page: 0, more: true, total: 0, loading: false, done: false })
  const strip = useRef()
  const busy = useRef(false)

  const loadNext = useCallback(() => {
    if (busy.current || !s.more) return
    busy.current = true
    const p = s.page + 1
    api.get('showcase', { p })
      .then(d => setS(v => ({ ...v, page: p, more: d.more, total: d.total, designs: d.designs || 0, done: true,
        cards: [...v.cards, ...d.cards.map(c => ({ ...emptyCard(c.theme), ...c }))] })))
      .catch(() => setS(v => ({ ...v, more: false, done: true })))
      .finally(() => { busy.current = false })
  }, [s.page, s.more])
  useEffect(() => { if (!s.done) loadNext() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const nearEnd = () => { const el = strip.current; return el && el.scrollLeft + el.clientWidth > el.scrollWidth - 900 }
  const slide = dir => {
    strip.current?.scrollBy({ left: dir * strip.current.clientWidth * 0.8, behavior: 'smooth' })
    if (dir > 0 && nearEnd()) loadNext()
  }
  const list = s.done && !s.cards.length ? [SAMPLE] : s.cards

  return (
    <section id="designs" className="s-sec first"><div className="wrap">
      <div className="s-row-head">
        <div>
          <span className="kicker">Real customer cards</span>
          <h2 className="s-title left">Card Designs</h2>
          <p className="s-sub left">PVC cards and the digital cards they open - tap any card to see it live.
            {s.designs > 1 && <> <b className="s-count">{s.designs.toLocaleString('en-IN')} card designs</b></>}</p>
          <Link className="s-all" to="/customers">See all card designs <F.FaArrowRight /></Link>
        </div>
        <div className="s-arrows"><button onClick={() => slide(-1)} aria-label="Previous"><F.FaChevronLeft /></button><button onClick={() => slide(1)} aria-label="Next"><F.FaChevronRight /></button></div>
      </div>
      {!s.done ? <div className="spinner" /> : (
        <div className="s-designs" ref={strip} onScroll={() => nearEnd() && loadNext()}>
          {list.map(c => <Item key={c.slug || 'sample'} c={c} />)}
          {s.more && <div className="s-design s-loading"><div className="spinner" /></div>}
        </div>
      )}
    </div></section>
  )
}
