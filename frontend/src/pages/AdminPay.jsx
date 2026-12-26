import { useCallback, useEffect, useState } from 'react'
import * as F from 'react-icons/fa6'
import { api, apiUrl } from '../api'
import { isSuper } from './AdminTeam'
import { waUrl } from '../messages'

const ST = { paid: ['Paid online', 't-approved'], verified: ['Checked - received', 't-approved'], claimed: ['To check', 't-pending'], failed: ['Not received', 't-rejected'] }
const when = s => new Date(String(s).replace(' ', 'T')).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
const wa = p => { const d = String(p).replace(/\D/g, ''); return d.length === 10 ? '91' + d : d }

// ---------- Payments: list + (Super Admin) how customers pay ----------
export default function AdminPay() {
  const [d, setD] = useState(null)
  const [pg, setPg] = useState(1)
  const [msg, setMsg] = useState(null)
  const load = useCallback(() => api.get('payList', { p: pg }).then(setD).catch(e => setD({ error: e.message })), [pg])
  useEffect(() => { load() }, [load])

  async function mark(p, status) {
    if (status === 'failed' && !window.confirm(`Mark payment of ${p.name} as NOT received?`)) return
    try { await api.post('paySet', { id: p.id, status }); load() } catch (x) { setMsg({ err: x.message }) }
  }

  return <>
    {isSuper() && <PaySettings />}
    {msg && <div className={`alert ${msg.ok ? 'ok' : 'err'}`} onClick={() => setMsg(null)}>{msg.ok || msg.err}</div>}
    <section className="panel">
      <h3><F.FaIndianRupeeSign /> Payments {d?.toCheck > 0 && <span className="tag t-pending">{d.toCheck} to check</span>}</h3>
      <p className="hint">Online (Razorpay) payments are checked automatically. For UPI and bank transfer, match the UTR number with your bank / UPI app, then press <b>Received</b>.</p>
      {!d ? <div className="spinner" /> : d.error ? <div className="alert err">{d.error}</div>
        : !d.items.length ? <p className="hint">No payments yet.</p>
        : <div className="adm-list">
          {d.items.map(p => <div key={p.id} className="adm-row pay-row">
            <span className="who"><span><b>{p.email || p.name} · ₹{Number(p.amount).toLocaleString('en-IN')}</b>
              <small>{[!p.email && p.phone, p.business, when(p.created)].filter(Boolean).join(' · ')}</small>
              <small>{p.method === 'upi' ? <>UPI · UTR <code>{p.utr}</code></> : p.method === 'bank' ? <>Bank transfer · UTR <code>{p.utr}</code></> : p.method === 'cash' ? <>Cash{p.utr && <> · Ref <code>{p.utr}</code></>}</> : <>Online · {p.payment_id}</>}</small></span></span>
            <div className="adm-meta">
              <span className={`tag ${ST[p.status]?.[1] || ''}`}>{ST[p.status]?.[0] || p.status}</span>
              {(p.method === 'upi' || p.method === 'bank') && p.status === 'claimed' && <>
                <button className="btn sm" onClick={() => mark(p, 'verified')}><F.FaCheck /> Received</button>
                <button className="btn sm light" onClick={() => mark(p, 'failed')}>Not received</button></>}
              {(p.status === 'verified' || p.status === 'paid') && <a className="btn sm light" href={apiUrl('invoice', { id: p.id })} target="_blank" rel="noopener"><F.FaFileInvoice /> Invoice</a>}
              {p.email ? <a className="btn sm light" href={`mailto:${p.email}?subject=${encodeURIComponent(`Your payment of ₹${p.amount}`)}`} aria-label="Email"><F.FaEnvelope /></a>
                : <a className="btn sm light" href={waUrl(wa(p.phone), `Hi ${p.name}, about your payment of ₹${p.amount}`)} target="_blank" rel="noopener"><F.FaWhatsapp /></a>}
            </div>
          </div>)}
        </div>}
      {d && !d.error && (pg > 1 || d.more) && <div className="acts">
        {pg > 1 && <button className="btn sm light" onClick={() => setPg(pg - 1)}>Newer</button>}
        {d.more && <button className="btn sm light" onClick={() => setPg(pg + 1)}>Older</button>}
      </div>}
    </section>
  </>
}

// also shown on Settings (burger menu), so the UPI ID is easy to find and change
// Super Admin -> Settings: who the invoice is from (name, address, GSTIN)
export function InvoiceSettings() {
  const [c, setC] = useState(null)
  const [msg, setMsg] = useState(null)
  useEffect(() => { api.get('invCfgGet').then(setC).catch(e => setMsg({ err: e.message })) }, [])
  if (!c) return msg ? <div className="alert err">{msg.err}</div> : null
  const set = k => e => setC({ ...c, [k]: e.target.value })
  async function save(e) {
    e.preventDefault()
    try { await api.post('invCfgSave', c); setMsg({ ok: 'Saved' }); if (!c.gstin) setC({ ...c, gstPct: 0 }) } catch (x) { setMsg({ err: x.message }) }
  }
  return <form className="panel" onSubmit={save}>
    <h3><F.FaFileInvoice /> Invoice details</h3>
    <p className="hint">Shown on every invoice. A paid card gets an <b>Invoice</b> button (Cards list and Payments) that opens a page to print or save as PDF. Fill a GSTIN only if you are GST registered - then it becomes a Tax Invoice and the price is shown as taxable value + GST.</p>
    <div className="team-grid">
      <label className="f"><span>Business name</span><input maxLength={100} value={c.name} onChange={set('name')} /></label>
      <label className="f"><span>Phone</span><input maxLength={40} value={c.phone} onChange={set('phone')} /></label>
      <label className="f"><span>Email</span><input type="email" maxLength={190} value={c.email} onChange={set('email')} /></label>
      <label className="f"><span>GSTIN (only if GST registered)</span><input maxLength={20} value={c.gstin} onChange={set('gstin')} placeholder="e.g. 07ABCDE1234F1Z5" /></label>
      {c.gstin && <label className="f"><span>GST % (included in the price)</span><input type="number" min={0} max={28} step="0.01" value={c.gstPct || 18} onChange={set('gstPct')} /></label>}
      <label className="f team-wide"><span>Address</span><textarea rows={3} maxLength={400} value={c.address} onChange={set('address')} /></label>
      <label className="f team-wide"><span>Note at the bottom (optional)</span><textarea rows={2} maxLength={300} value={c.note} onChange={set('note')} placeholder="e.g. Terms, bank details or a thank-you line" /></label>
    </div>
    {msg && <div className={`alert ${msg.ok ? 'ok' : 'err'}`} onClick={() => setMsg(null)}>{msg.ok || msg.err}</div>}
    <div className="acts"><button className="btn sm">Save</button></div>
  </form>
}

export function PaySettings() {
  const [c, setC] = useState(null)
  const [msg, setMsg] = useState(null)
  useEffect(() => { api.get('payCfgGet').then(x => setC({ ...x, rzpSecret: '' })).catch(e => setMsg({ err: e.message })) }, [])
  if (!c) return msg ? <div className="alert err">{msg.err}</div> : null
  const set = k => e => setC({ ...c, [k]: e.target.value })
  async function save(e) {
    e.preventDefault()
    try { await api.post('payCfgSave', c); setMsg({ ok: 'Saved' }); setC({ ...c, hasSecret: c.rzpKey ? (c.hasSecret || !!c.rzpSecret) : false, rzpSecret: '' }) } catch (x) { setMsg({ err: x.message }) }
  }
  return <form className="panel" onSubmit={save}>
    <h3><F.FaGear /> How customers pay <a href="../payment" target="_blank" rel="noopener">Open payment page</a></h3>
    <p className="hint">Fill a UPI ID to show a UPI QR code, and / or your bank account for bank transfer (NEFT / IMPS). Add Razorpay keys (from your Razorpay dashboard) to also take online payments. Nothing filled = customers are sent to WhatsApp.</p>
    <div className="team-grid">
      <label className="f"><span>Price (₹)</span><input type="number" min={1} max={100000} value={c.price} onChange={set('price')} /></label>
      <label className="f"><span>UPI ID</span><input placeholder="yourname@okhdfcbank" value={c.upi} onChange={set('upi')} /></label>
      <label className="f"><span>Name shown in UPI app</span><input maxLength={60} placeholder="Tip-Top-NFC" value={c.payee} onChange={set('payee')} /></label>
      <label className="f team-wide"><span>Bank account details (shown on the payment page)</span><textarea rows={4} maxLength={400} placeholder={'Account name: ...\nA/c No.: ...\nIFSC Code: ...\nBank / Branch: ...'} value={c.bank || ''} onChange={set('bank')} /></label>
      <label className="f"><span>Razorpay Key ID</span><input placeholder="rzp_live_..." value={c.rzpKey} onChange={set('rzpKey')} /></label>
      <label className="f"><span>Razorpay Key Secret {c.hasSecret && '(saved - empty = keep)'}</span><input type="password" autoComplete="off" value={c.rzpSecret} onChange={set('rzpSecret')} /></label>
    </div>
    <label className="check"><input type="checkbox" checked={!!c.festOffer} onChange={e => setC({ ...c, festOffer: e.target.checked })} /> Festival offers: on festival days the price goes down by itself (Diwali, Holi, Christmas, New Year 15%, other big festivals 12%, the rest 10%) and the website shows the offer</label>
    {msg && <div className={`alert ${msg.ok ? 'ok' : 'err'}`}>{msg.ok || msg.err}</div>}
    <div className="acts"><button className="btn sm">Save</button></div>
  </form>
}
