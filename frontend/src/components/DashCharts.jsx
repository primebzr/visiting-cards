import { useState } from 'react'
import * as F from 'react-icons/fa6'

// dashboard charts, plain SVG (no chart library): one measure at a time over the last 14 days, picked with tabs,
// plus simple bar lists for "how many of each". Every chart also has a hidden table for screen readers.
const short = d => new Date(d + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
const long = d => new Date(d + 'T00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })

// a nice top for the axis: 1, 2, 5, 10, 20, 50 ...
const niceMax = n => { if (n <= 4) return Math.max(1, n); const p = 10 ** Math.floor(Math.log10(n)); return [1, 2, 2.5, 5, 10].map(m => m * p).find(v => v >= n) }

function Columns({ days, values, unit }) {
  const [hi, setHi] = useState(null)
  const W = 320, H = 150, L = 26, B = 22, T = 10
  const max = niceMax(Math.max(...values, 0))
  const slot = (W - L) / values.length, bw = Math.min(24, slot - 4)
  const y = v => T + (H - T - B) * (1 - v / max)
  const bar = (x, v) => { const top = y(v), base = H - B, h = base - top, r = Math.min(4, h)
    return h <= 0 ? '' : `M${x},${base}V${top + r}Q${x},${top} ${x + r},${top}H${x + bw - r}Q${x + bw},${top} ${x + bw},${top + r}V${base}Z` }
  return <div className="dc-plot">
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${unit} per day, last 14 days`} onMouseLeave={() => setHi(null)}>
      {(max % 2 ? [0, max] : [0, max / 2, max]).map(v => <g key={v}>
        <line x1={L} x2={W} y1={y(v)} y2={y(v)} className={v ? 'dc-grid' : 'dc-base'} />
        <text x={L - 6} y={y(v) + 3.5} className="dc-ax" textAnchor="end">{v}</text>
      </g>)}
      {values.map((v, i) => { const x = L + i * slot + (slot - bw) / 2
        return <g key={days[i]}>
          <path d={bar(x, v)} className={`dc-bar ${hi === i ? 'on' : ''}`} />
          {/* hit area: the whole day column, bigger than the bar */}
          <rect x={L + i * slot} y={T} width={slot} height={H - T} fill="transparent" onMouseEnter={() => setHi(i)} onClick={() => setHi(i)}
            tabIndex={0} onFocus={() => setHi(i)} onBlur={() => setHi(null)} aria-label={`${long(days[i])}: ${v} ${unit}`} />
        </g> })}
      {[0, 7, values.length - 1].map(i => <text key={i} x={L + i * slot + slot / 2} y={H - 6} className="dc-ax" textAnchor="middle">{short(days[i])}</text>)}
    </svg>
    {hi !== null && <div className="dc-tip" style={{ left: `${((L + hi * slot + slot / 2) / W) * 100}%` }}>
      <small>{long(days[hi])}</small><b>{values[hi]}</b> {unit}</div>}
  </div>
}

// label - bar - number rows; bars share one scale (the biggest row = full width)
function BarList({ rows, empty }) {
  const max = Math.max(...rows.map(r => r[1]), 0)
  if (!max) return <p className="hint">{empty}</p>
  return <div className="dc-list">
    {rows.map(([l, n, I]) => <div key={l} className="dc-row" title={`${l}: ${n}`}>
      <span className="dc-l">{I && <I />}{l}</span>
      <span className="dc-track"><i style={{ width: n ? `max(${(n / max) * 100}%, 6px)` : 0 }} /></span>
      <b>{n}</b>
    </div>)}
  </div>
}

const SrTable = ({ head, rows }) => <table className="vh"><thead><tr>{head.map(h => <th key={h}>{h}</th>)}</tr></thead>
  <tbody>{rows.map(r => <tr key={r[0]}>{r.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody></table>

export function TrendChart({ chart, sup }) {
  const tabs = [['views', 'Views', 'views'], ['enquiries', 'Enquiries', 'enquiries'], sup ? ['cards', 'New cards', 'new cards'] : ['reviews', 'Reviews', 'reviews']]
  const [k, setK] = useState('views')
  if (!chart) return null
  const [, label, unit] = tabs.find(t => t[0] === k)
  const values = chart[k] || [], total = values.reduce((a, b) => a + b, 0)
  const counting = k === 'views' && chart.viewsFrom && chart.viewsFrom > chart.days[0]
  return <section className="panel dc">
    <h3><F.FaChartColumn /> Last 14 days</h3>
    <div className="dc-tabs" role="tablist">
      {tabs.map(([id, l]) => <button key={id} type="button" role="tab" aria-selected={k === id} className={k === id ? 'on' : ''} onClick={() => setK(id)}>{l}</button>)}
    </div>
    <div className="dc-total"><b>{total.toLocaleString('en-IN')}</b> {unit} in 14 days</div>
    <Columns days={chart.days} values={values} unit={unit} />
    {counting && <p className="hint dc-note">Day-wise views are counted from {short(chart.viewsFrom)}. Older views are in the total only.</p>}
    {!chart.viewsFrom && k === 'views' && <p className="hint dc-note">Day-wise views start from today - this chart fills up as people open the cards.</p>}
    <SrTable head={['Day', label]} rows={chart.days.map((d, i) => [long(d), values[i]])} />
  </section>
}

export function Breakdown({ cards, statusNames, chart, enqTypes }) {
  const cardRows = Object.keys(statusNames).map(s => [statusNames[s], cards[s] || 0]).filter(r => r[1] > 0)
  const enqRows = Object.keys(enqTypes).map(t => [enqTypes[t][0], chart?.enqTypes?.[t] || 0, enqTypes[t][1]])
  return <section className="panel dc">
    <h3><F.FaChartBar /> Cards by status</h3>
    <BarList rows={cardRows} empty="No cards yet." />
    <SrTable head={['Status', 'Cards']} rows={cardRows.map(r => [r[0], r[1]])} />
    <h3 className="dc-h2"><F.FaInbox /> Enquiries by type <small>30 days</small></h3>
    <BarList rows={enqRows} empty="No enquiries in the last 30 days." />
    <SrTable head={['Type', 'Enquiries']} rows={enqRows.map(r => [r[0], r[1]])} />
  </section>
}
