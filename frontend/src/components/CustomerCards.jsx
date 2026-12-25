import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import * as F from 'react-icons/fa6'
import { APP, api } from '../api'
import { emptyCard, sampleFor } from '../themes'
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

// one customer: the digital card in a phone + their printed PVC card; the whole thing opens the live card
export function Item({ c }) {
  const [ref, near] = useNearScreen()
  return (
    <div ref={ref} className="s-design">
      {(() => {
        const inner = <>
          <div className="s-design-phone">{near ? <Phone url={c.url}><CardView card={c} preview /></Phone> : <div className="phone sk" />}</div>
          {/* the customer's printed PVC card, beside the phone */}
          <div className="s-pvc">{near && <NfcCard card={c} url={c.url} />}</div>
        </>
        return c.url ? <a className="s-duo" href={c.url} aria-label={`Open ${c.business || c.name} card`}>{inner}</a> : <div className="s-duo">{inner}</div>
      })()}
      {c.url ? <a className="s-design-name" href={c.url}>{c.business || c.name}</a> : <b>{c.business || c.name}</b>}
      {c.url && <a className="s-open" href={c.url}>Open card <F.FaArrowUpRightFromSquare /></a>}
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
      .then(d => setS(v => ({ ...v, page: p, more: d.more, total: d.total, done: true,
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
            {s.total > 1 && <> <b className="s-count">{s.total.toLocaleString('en-IN')} customers</b></>}</p>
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
