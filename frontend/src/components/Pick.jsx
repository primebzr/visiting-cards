import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import * as F from 'react-icons/fa6'
import './pick.css'

// Our own dropdown and date picker, in place of the phone's plain grey ones.
// On a phone they open as a sheet from the bottom; on a computer as a small box under the field.
const small = () => window.matchMedia('(max-width: 700px)').matches
const norm = o => Array.isArray(o) ? { value: String(o[0]), label: o[1] } : typeof o === 'object' ? { ...o, value: String(o.value) } : { value: String(o), label: String(o) }

function usePop(onClose) {
  const box = useRef(null)
  useEffect(() => {
    const out = e => { if (box.current && !box.current.contains(e.target)) onClose() }
    const esc = e => { if (e.key === 'Escape') onClose() }
    document.addEventListener('pointerdown', out); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', out); document.removeEventListener('keydown', esc) }
  }, [onClose])
  return box
}

// the list / calendar: under the field on a computer, a bottom sheet on a phone
function Pop({ title, onClose, anchor, children }) {
  const sheet = small()
  const box = usePop(onClose)
  const [pos, setPos] = useState(null)
  useEffect(() => {
    if (sheet || !anchor.current) return
    const r = anchor.current.getBoundingClientRect()
    const below = innerHeight - r.bottom > 300 || r.top < 300
    setPos({ left: Math.min(r.left, innerWidth - Math.max(r.width, 260) - 8), width: Math.max(r.width, 260), ...(below ? { top: r.bottom + 6 } : { bottom: innerHeight - r.top + 6 }) })
  }, [sheet, anchor])
  useEffect(() => { if (!sheet) return; const o = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = o } }, [sheet])
  if (!sheet && !pos) return null
  const el = <div className={sheet ? 'pk-bg' : 'pk-float'}>
    <div ref={box} className={sheet ? 'pk-sheet' : 'pk-drop'} style={sheet ? undefined : pos} role="dialog" aria-label={title || 'Choose'}>
      {sheet && <div className="pk-head"><b>{title || 'Choose'}</b><button type="button" onClick={onClose} aria-label="Close"><F.FaXmark /></button></div>}
      {children}
    </div>
  </div>
  return createPortal(el, document.body)
}

export default function Pick({ value, onChange, options, placeholder = 'Choose...', title, className = '', disabled, 'aria-label': aria }) {
  const [open, setOpen] = useState(false)
  const btn = useRef(null)
  const list = options.map(norm)
  const cur = list.find(o => o.value === String(value ?? ''))
  const close = () => setOpen(false)
  function choose(v) { onChange(v); close(); btn.current?.focus() }
  function keys(e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const i = list.findIndex(o => o.value === String(value ?? ''))
      const n = list[Math.min(list.length - 1, Math.max(0, i + (e.key === 'ArrowDown' ? 1 : -1)))]
      if (n) onChange(n.value)
    }
  }
  return <>
    <button type="button" ref={btn} className={`pk ${open ? 'on' : ''} ${className}`} disabled={disabled} aria-haspopup="listbox" aria-expanded={open} aria-label={aria || title}
      onClick={() => setOpen(!open)} onKeyDown={keys}>
      {cur?.icon && <span className="pk-ic">{cur.icon}</span>}
      <span className={`pk-val ${cur ? '' : 'pk-ph'}`}>{cur ? cur.label : placeholder}</span>
      <F.FaChevronDown className="pk-car" />
    </button>
    {open && <Pop title={title || aria} onClose={close} anchor={btn}>
      <ul className="pk-list" role="listbox">
        {list.map(o => <li key={o.value} role="option" aria-selected={o.value === String(value ?? '')}>
          <button type="button" className={o.value === String(value ?? '') ? 'sel' : ''} onClick={() => choose(o.value)}>
            {o.icon && <span className="pk-ic">{o.icon}</span>}
            <span>{o.label}{o.sub && <small>{o.sub}</small>}</span>
            {o.value === String(value ?? '') && <F.FaCheck className="pk-tick" />}
          </button>
        </li>)}
      </ul>
    </Pop>}
  </>
}

// ---------- date ----------
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const parse = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null }
const DAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']

function Calendar({ value, min, onPick }) {
  const sel = parse(value), lo = parse(min)
  const [view, setView] = useState(() => { const d = sel || lo || new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const first = (view.getDay() + 6) % 7, days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate()
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => new Date(view.getFullYear(), view.getMonth(), i + 1))]
  const today = iso(new Date())
  const move = n => setView(new Date(view.getFullYear(), view.getMonth() + n, 1))
  const canBack = !lo || new Date(view.getFullYear(), view.getMonth(), 0) >= lo
  return <div className="pk-cal">
    <div className="pk-cal-top">
      <button type="button" onClick={() => move(-1)} disabled={!canBack} aria-label="Previous month"><F.FaChevronLeft /></button>
      <b>{view.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</b>
      <button type="button" onClick={() => move(1)} aria-label="Next month"><F.FaChevronRight /></button>
    </div>
    <div className="pk-grid">
      {DAYS.map(d => <span key={d} className="pk-dn">{d}</span>)}
      {cells.map((d, i) => d ? <button type="button" key={i} disabled={lo && d < lo} onClick={() => onPick(iso(d))}
        className={`${iso(d) === value?.slice(0, 10) ? 'sel' : ''} ${iso(d) === today ? 'today' : ''}`}>{d.getDate()}</button> : <span key={i} />)}
    </div>
    {(!lo || lo <= new Date()) && <button type="button" className="pk-today" onClick={() => onPick(today)}>Today</button>}
  </div>
}

export function DatePick({ value, onChange, min, placeholder = 'Pick a date', title = 'Pick a date', required }) {
  const [open, setOpen] = useState(false)
  const btn = useRef(null)
  const d = parse(value)
  return <>
    <button type="button" ref={btn} className={`pk pk-date ${open ? 'on' : ''}`} aria-label={title} onClick={() => setOpen(!open)}>
      <F.FaRegCalendar className="pk-ic" />
      <span className={`pk-val ${d ? '' : 'pk-ph'}`}>{d ? d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : placeholder}</span>
      <F.FaChevronDown className="pk-car" />
    </button>
    {required && <input className="pk-req" tabIndex={-1} required value={value || ''} onChange={() => {}} aria-hidden="true" />}
    {open && <Pop title={title} onClose={() => setOpen(false)} anchor={btn}><Calendar value={value} min={min} onPick={v => { onChange(v); setOpen(false) }} /></Pop>}
  </>
}

// date + time ("2027-03-23T10:30"), for scheduling blog posts
const SLOTS = Array.from({ length: 48 }, (_, i) => { const h = Math.floor(i / 2), m = i % 2 ? '30' : '00'; return [`${String(h).padStart(2, '0')}:${m}`, `${(h % 12) || 12}:${m} ${h < 12 ? 'am' : 'pm'}`] })
export function DateTimePick({ value, onChange }) {
  const [date, time] = [(value || '').slice(0, 10), (value || '').slice(11, 16) || '10:00']
  const slots = SLOTS.some(s => s[0] === time) ? SLOTS : [[time, time], ...SLOTS]
  return <div className="pk-dt">
    <DatePick value={date} onChange={v => onChange(`${v}T${time}`)} />
    <Pick value={time} options={slots} title="Pick a time" onChange={v => onChange(`${date || iso(new Date())}T${v}`)} />
  </div>
}
