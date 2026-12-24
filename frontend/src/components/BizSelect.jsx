import { useEffect, useMemo, useRef, useState } from 'react'
import * as F from 'react-icons/fa6'
import { BUSINESSES, GROUPS, businessOf } from '../businesses'
import { Icon } from '../icons'
import { THEMES } from '../themes'
import './bizselect.css'

// "Type of business" picker: a button showing the chosen type; opens a searchable grid (4 in a row) grouped by category
// (centred box on laptop, sheet from the bottom on phone). Only our business types can be chosen.
export default function BizSelect({ value, onChange, autoOpen = false }) {
  const [open, setOpen] = useState(autoOpen)
  const [q, setQ] = useState('')
  const [group, setGroup] = useState('')
  const [hi, setHi] = useState(0) // highlighted option (keyboard)
  const search = useRef()
  const sel = businessOf(value)

  const list = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean)
    return BUSINESSES.filter(b => (!group || b.group === group)
      && words.every(w => `${b.label} ${b.title} ${GROUPS[b.group].label}`.toLowerCase().includes(w)))
  }, [q, group])

  useEffect(() => {
    if (!open) return
    setHi(0)
    const t = setTimeout(() => search.current?.focus(), 50)
    const esc = e => e.key === 'Escape' && setOpen(false)
    addEventListener('keydown', esc)
    document.body.style.overflow = 'hidden'
    return () => { clearTimeout(t); removeEventListener('keydown', esc); document.body.style.overflow = '' }
  }, [open])
  useEffect(() => setHi(0), [q, group])

  const pick = b => { onChange(b.key); setOpen(false); setQ(''); setGroup('') }
  // results grouped under their category headings; keys move through them in the same order (4 tiles a row)
  const byGroup = Object.keys(GROUPS).map(g => [g, list.filter(b => b.group === g)]).filter(([, l]) => l.length)
  const ordered = byGroup.flatMap(([, l]) => l)
  function keys(e) {
    const move = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 4, ArrowUp: -4 }[e.key]
    if (move) { e.preventDefault(); setHi(i => Math.min(Math.max(i + move, 0), ordered.length - 1)) }
    if (e.key === 'Enter') { e.preventDefault(); ordered[hi] && pick(ordered[hi]) }
  }
  useEffect(() => { document.getElementById(`bs-o-${hi}`)?.scrollIntoView({ block: 'nearest' }) }, [hi])
  let n = -1
  return <div>
    <button type="button" className={`bs-btn ${sel ? 'on' : ''}`} onClick={() => setOpen(true)} aria-haspopup="listbox">
      {sel ? <><span className="bs-ic"><Icon name={sel.icon} /></span><span className="bs-txt">{sel.label}<small>{GROUPS[sel.group].label}</small></span></>
        : <span className="bs-ph"><F.FaMagnifyingGlass /> Choose your business type</span>}
      <F.FaChevronDown className="bs-caret" />
    </button>

    {open && <div className="bs-bg" onClick={() => setOpen(false)}>
      <div className="bs-pop" role="dialog" aria-label="Type of business" onClick={e => e.stopPropagation()}>
        <div className="bs-head"><b>Type of business</b><button type="button" onClick={() => setOpen(false)} aria-label="Close"><F.FaXmark /></button></div>
        <label className="bs-search"><F.FaMagnifyingGlass />
          <input ref={search} placeholder="Search - e.g. dentist, bakery, salon" value={q} onChange={e => setQ(e.target.value)} onKeyDown={keys} />
          {q && <button type="button" onClick={() => setQ('')} aria-label="Clear"><F.FaXmark /></button>}</label>
        <div className="bs-groups">
          <button type="button" className={!group ? 'on' : ''} onClick={() => setGroup('')}>All</button>
          {Object.entries(GROUPS).map(([k, g]) => <button type="button" key={k} className={group === k ? 'on' : ''} onClick={() => setGroup(k)}><Icon name={g.icon} /> {g.label}</button>)}
        </div>
        <div className="bs-list" role="listbox">
          {byGroup.map(([g, items]) => <div key={g}>
            <p className="bs-gh">{GROUPS[g].label}</p>
            <div className="bs-tiles">{items.map(b => { n++; const i = n
              return <button type="button" key={b.key} id={`bs-o-${i}`} role="option" aria-selected={b.key === value}
                className={`bs-opt ${b.key === value ? 'sel' : ''} ${i === hi ? 'hi' : ''}`} onMouseEnter={() => setHi(i)} onClick={() => pick(b)}>
                <span className="bs-ic" style={{ background: THEMES[b.theme]?.primary }}><Icon name={b.icon} /></span><b>{b.label}</b>
                {b.key === value && <F.FaCircleCheck className="bs-tick" />}
              </button> })}</div>
          </div>)}
          {!list.length && <p className="bs-none">No match. Try another word, or pick the closest type - we can adjust it for you.</p>}
        </div>
      </div>
    </div>}
  </div>
}
