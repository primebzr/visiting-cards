import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import * as F from 'react-icons/fa6'
import { APP } from '../api'
import Brand from './Brand'

// website pages in the menu (server pages are plain links, app pages use the router)
export const MENU = [
  ['', 'Home', true, F.FaHouse], ['how-it-works', 'How it works', false, F.FaListCheck], ['customers', 'Card designs', false, F.FaIdCard],
  ['blog', 'Blog', false, F.FaNewspaper], ['about-us', 'About', false, F.FaCircleInfo], ['contact-us', 'Contact', false, F.FaPhone],
]

// Website header: logo, menu (a slide-down list on phones) and the main button
export default function SiteHeader() {
  const [open, setOpen] = useState(false)
  const hdr = useRef(null)
  const { pathname } = useLocation()
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    // the phone menu fits the space left between the header (below the festival bar) and the bottom tab bar, and scrolls inside
    const fit = () => {
      const h = hdr.current, tb = document.querySelector('.tabbar')
      const tbH = tb && getComputedStyle(tb).display !== 'none' ? tb.getBoundingClientRect().height : 0
      if (!h) return
      const top = h.getBoundingClientRect().bottom, s = document.documentElement.style
      s.setProperty('--menu-top', top + 'px'); s.setProperty('--menu-room', Math.max(220, innerHeight - top - tbH - 8) + 'px')
    }
    fit(); addEventListener('resize', fit)
    const esc = e => e.key === 'Escape' && setOpen(false)
    addEventListener('keydown', esc)
    // no overflow lock (it breaks the sticky header on Android); close the menu if the page scrolls instead
    const y0 = scrollY, sc = () => Math.abs(scrollY - y0) > 30 && setOpen(false)
    addEventListener('scroll', sc, { passive: true })
    return () => { removeEventListener('keydown', esc); removeEventListener('scroll', sc); removeEventListener('resize', fit) }
  }, [open])
  const here = p => pathname.replace(/^\/|\/$/g, '') === p
  return (
    <header ref={hdr} className={`s-nav ${open ? 'open' : ''}`}>
      <div className="wrap">
        <Brand />
        <nav className="s-menu" id="site-menu" aria-label="Main menu">
          {MENU.map(([p, l, app, I]) => app
            ? <Link key={p} to={`/${p}`} className={here(p) ? 'on' : ''} aria-current={here(p) ? 'page' : undefined}><I className="s-mi" />{l}</Link>
            : <a key={p} href={`${APP.base}${p}`}><I className="s-mi" />{l}</a>)}
          <Link to="/create-my-card" className={`s-acc ${here('create-my-card') ? 'on' : ''}`}><F.FaPlus className="s-mi" />Create My Card</Link>
          <Link to="/account" className={`s-acc2 ${here('account') || here('login') ? 'on' : ''}`}><F.FaCircleUser className="s-mi" />Account</Link>
        </nav>
        <button type="button" className="s-burger" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen(!open)}>
          {open ? <F.FaXmark /> : <F.FaBars />}
        </button>
      </div>
      {open && <button type="button" className="s-backdrop" aria-label="Close menu" onClick={() => setOpen(false)} />}
    </header>
  )
}
