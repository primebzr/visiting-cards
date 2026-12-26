import { useEffect, useState } from 'react'
import * as F from 'react-icons/fa6'
import { api, apiUrl } from '../api'
import { isSuper } from './AdminTeam'

const HOW = { upi: 'UPI', bank: 'Bank transfer', cash: 'Cash', razorpay: 'Online' }
const day = s => new Date(String(s).replace(' ', 'T')).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

// Invoices page: every received payment (Super Admin) or those of the customer's own cards - open, print or email
export default function AdminInvoices() {
  const sup = isSuper()
  const [pg, setPg] = useState(1)
  const [d, setD] = useState(null)
  const [open, setOpen] = useState(0) // the invoice whose email box is open
  const [to, setTo] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  useEffect(() => { setD(null); api.get('invList', { p: pg }).then(setD).catch(e => setD({ error: e.message })) }, [pg])

  function startMail(i) { setOpen(open === i.id ? 0 : i.id); setTo(sup ? i.email : d.me); setMsg(null) }
  async function send(e, i) {
    e.preventDefault(); setBusy(true); setMsg(null)
    try { const r = await api.post('invMail', { id: i.id, to }); setMsg({ id: i.id, ok: `Invoice ${i.no} sent to ${r.to}` }); setOpen(0) }
    catch (x) { setMsg({ id: i.id, err: x.message }) }
    setBusy(false)
  }

  return <section className="panel">
    <h3><F.FaFileInvoice /> Invoices</h3>
    <p className="hint">Every received payment gets an invoice with its own number. Open it to print or save as PDF, or email it.{sup && <> The name, address and GSTIN on it are set in <b>Settings → Invoice details</b>.</>}</p>
    {!d ? <div className="spinner" /> : d.error ? <div className="alert err">{d.error}</div>
      : !d.items.length ? <p className="hint">No invoices yet - an invoice appears here once a payment is received.</p>
      : <div className="adm-list">
        {d.items.map(i => <div key={i.id} className="adm-row pay-row inv-row">
          <span className="who"><span><b>{i.no} · ₹{i.amount.toLocaleString('en-IN')}</b>
            <small>{[i.business || i.name, i.slug && `/${i.slug}`].filter(Boolean).join(' · ')}</small>
            <small>{day(i.date)} · {HOW[i.method] || i.method}{i.email && <> · {i.email}</>}</small></span></span>
          <div className="adm-meta">
            <a className="btn sm light" href={apiUrl('invoice', { id: i.id })} target="_blank" rel="noopener"><F.FaEye /> View / Print</a>
            <button type="button" className="btn sm" onClick={() => startMail(i)} aria-expanded={open === i.id}><F.FaEnvelope /> Email</button>
          </div>
          {open === i.id && <form className="inv-mail" onSubmit={e => send(e, i)}>
            {sup ? <label className="f"><span>Send to</span><input type="email" required value={to} onChange={e => setTo(e.target.value)} placeholder="customer@example.com" /></label>
              : <p className="hint">The invoice will be sent to your login email <b>{d.me}</b>.</p>}
            <div className="acts"><button className="btn sm" disabled={busy}>{busy ? 'Sending...' : 'Send invoice'}</button><button type="button" className="btn sm light" onClick={() => setOpen(0)}>Cancel</button></div>
          </form>}
          {msg?.id === i.id && <div className={`alert ${msg.ok ? 'ok' : 'err'} inv-msg`} onClick={() => setMsg(null)}>{msg.ok || msg.err}</div>}
        </div>)}
      </div>}
    {d && !d.error && (pg > 1 || d.more) && <div className="acts">
      {pg > 1 && <button className="btn sm light" onClick={() => setPg(pg - 1)}>Newer</button>}
      {d.more && <button className="btn sm light" onClick={() => setPg(pg + 1)}>Older</button>}
    </div>}
  </section>
}
