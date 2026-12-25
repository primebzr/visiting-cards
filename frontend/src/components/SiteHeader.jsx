import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import * as F from 'react-icons/fa6'
import { APP } from '../api'
import Brand from './Brand'
import InstallButton from './AppInstall'

// website pages in the menu (server pages are plain links, app pages use the router)
export const MENU = [
  ['', 'Home', true, F.FaHouse], ['how-it-works', 'How it works', false, F.FaListCheck], ['customers', 'Card designs', false, F.FaIdCard],
  ['blog', 'Blog', false, F.FaNewspaper], ['about-us', 'About', false, F.FaCircleInfo], ['contact-us', 'Contact', false, F.FaPhone],
]

// Website header: logo, menu (a slide-down list on phones) and the main button
export default function SiteHeader() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const esc = e => e.key === 'Escape' && setOpen(false)
    addEventListener('keydown', esc)
    document.documentElement.classList.add('menu-lock') // page behind the menu does not scroll
    return () => { removeEventListener('keydown', esc); document.documentElement.classList.remove('menu-lock') }
  }, [open])
  const here = p => pathname.replace(/^\/|\/$/g, '') === p
  return (
    <header className={`s-nav ${open ? 'open' : ''}`}>
      <div className="wrap">
        <Brand />
        <nav className="s-menu" id="site-menu" aria-label="Main menu">
          {MENU.map(([p, l, app, I]) => app
            ? <Link key={p} to={`/${p}`} className={here(p) ? 'on' : ''} aria-current={here(p) ? 'page' : undefined}><I className="s-mi" />{l}</Link>
            : <a key={p} href={`${APP.base}${p}`}><I className="s-mi" />{l}</a>)}
          <Link to="/login"><F.FaCircleUser className="s-mi" />Login</Link>
          <Link className="btn sm s-menu-cta" to="/create-my-card"><F.FaIdCard /> Create My Card</Link>
        </nav>
        <span className="s-nav-inst" title="Install App"><InstallButton className="s-inst-btn" /></span>
        <Link className="btn sm s-nav-cta" to="/create-my-card">Create My Card</Link>
        <button type="button" className="s-burger" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen(!open)}>
          {open ? <F.FaXmark /> : <F.FaBars />}
        </button>
      </div>
      {open && <button type="button" className="s-backdrop" aria-label="Close menu" onClick={() => setOpen(false)} />}
    </header>
  )
}
