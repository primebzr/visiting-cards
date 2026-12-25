import { useMemo, useState } from 'react'
import * as F from 'react-icons/fa6'
import { Icon } from '../icons'
import { itemImg } from '../api'
import { MSG, waUrl } from '../messages'
import Pick from './Pick'

// numeric value of a price field ("1,500" -> 1500); null for text like "Price on request"
export const priceNum = p => (p && /^[\d,.\s]+$/.test(p) ? Number(p.replace(/[,\s]/g, '')) : null)
export const rupees = n => '₹' + n.toLocaleString('en-IN')
export const offPct = s => { const p = priceNum(s.price), m = priceNum(s.mrp); return p && m && m > p ? Math.round((1 - p / m) * 100) : 0 }

const SORTS = { relevance: 'Relevance', low: 'Price - Low to High', high: 'Price - High to Low', discount: 'Discount', az: 'Name A - Z' }

// Product list for shops: search, category chips, offer banner, filters, sort, wishlist and add-to-cart
export default function Shop({ banner, items, cart, wish, onAdd, onQty, onWish, onOpen, onCart }) {
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [sort, setSort] = useState('relevance')
  const [panel, setPanel] = useState(false)
  const [f, setF] = useState({ min: '', max: '', stock: false, wish: false })
  const cats = [...new Set(items.map(s => s.category).filter(Boolean))]
  const filtersOn = [f.min, f.max, f.stock, f.wish].filter(Boolean).length
  const cartCount = Object.values(cart).reduce((a, b) => a + b, 0)

  const list = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean)
    const rows = items.map((s, i) => ({ s, i, p: priceNum(s.price) })).filter(({ s, p }) =>
      (!cat || s.category === cat) &&
      words.every(w => `${s.title} ${s.desc || ''} ${s.category || ''}`.toLowerCase().includes(w)) &&
      (!f.min || (p !== null && p >= +f.min)) && (!f.max || (p !== null && p <= +f.max)) &&
      (!f.stock || s.stock !== 'out') && (!f.wish || wish.includes(s.title)))
    const by = { low: (a, b) => (a.p ?? 1e12) - (b.p ?? 1e12), high: (a, b) => (b.p ?? -1) - (a.p ?? -1),
      discount: (a, b) => offPct(b.s) - offPct(a.s), az: (a, b) => a.s.title.localeCompare(b.s.title) }
    return by[sort] ? [...rows].sort(by[sort]) : rows
  }, [items, q, cat, sort, f, wish])

  return <div className="shop">
    <div className="shop-top">
      <label className="shop-search"><F.FaMagnifyingGlass /><input placeholder="Search products" value={q} onChange={e => setQ(e.target.value)} />
        {q && <button onClick={() => setQ('')} aria-label="Clear search"><F.FaXmark /></button>}</label>
      <button className="shop-cart" onClick={onCart} aria-label="Cart"><F.FaCartShopping />{cartCount > 0 && <i key={cartCount}>{cartCount}</i>}</button>
    </div>
    {cats.length > 1 && <div className="shop-cats">
      <button className={!cat ? 'on' : ''} onClick={() => setCat('')}>All</button>
      {cats.map(c => <button key={c} className={cat === c ? 'on' : ''} onClick={() => setCat(cat === c ? '' : c)}>{c}</button>)}
    </div>}
    {banner && <div className="shop-banner">{banner}</div>}
    <div className="shop-bar">
      <span>{list.length} product{list.length === 1 ? '' : 's'}</span>
      <div className="shop-sort"><Pick className="pk-sm" value={sort} onChange={setSort} title="Sort by" aria-label="Sort" options={Object.entries(SORTS).map(([k, l]) => ({ value: k, label: l, icon: <F.FaArrowDownWideShort /> }))} /></div>
      <button className={`shop-filter ${filtersOn ? 'on' : ''}`} onClick={() => setPanel(!panel)}><F.FaFilter /> Filter{filtersOn ? ` (${filtersOn})` : ''}</button>
    </div>
    {panel && <div className="shop-panel">
      <b>Price (₹)</b>
      <div className="shop-range">
        <input type="number" min="0" placeholder="Min" value={f.min} onChange={e => setF({ ...f, min: e.target.value })} />
        <span>to</span>
        <input type="number" min="0" placeholder="Max" value={f.max} onChange={e => setF({ ...f, max: e.target.value })} />
      </div>
      <label><input type="checkbox" checked={f.stock} onChange={e => setF({ ...f, stock: e.target.checked })} /> In stock only</label>
      <label><input type="checkbox" checked={f.wish} onChange={e => setF({ ...f, wish: e.target.checked })} /> My wishlist only ({wish.length})</label>
      <div className="shop-panel-btns">
        <button onClick={() => setF({ min: '', max: '', stock: false, wish: false })}>Clear all</button>
        <button className="go" onClick={() => setPanel(false)}>Show {list.length} results</button>
      </div>
    </div>}

    <div className="shop-grid">
      {list.map(({ s, i }) => {
        const off = offPct(s), qty = cart[s.title] || 0, out = s.stock === 'out', liked = wish.includes(s.title)
        return <div key={i} className={`shop-item ${out ? 'out' : ''}`}>
          <button className="shop-img" onClick={() => onOpen(i)} aria-label={s.title}>
            {itemImg(s) ? <img src={itemImg(s)} alt="" loading="lazy" /> : <Icon name={s.icon} />}
            {off > 0 && <em>{off}% OFF</em>}
            {out && <strong>Out of stock</strong>}
          </button>
          <button className={`shop-heart ${liked ? 'on' : ''}`} onClick={() => onWish(s.title)} aria-label={liked ? 'Remove from wishlist' : 'Add to wishlist'}>
            {liked ? <F.FaHeart /> : <F.FaRegHeart />}</button>
          <button className="shop-name" onClick={() => onOpen(i)}>{s.title}</button>
          <div className="shop-price">
            {priceNum(s.price) !== null ? <b>{rupees(priceNum(s.price))}</b> : <b className="txt">{s.price || 'Ask for price'}</b>}
            {off > 0 && <><s>{rupees(priceNum(s.mrp))}</s><i>{off}% off</i></>}
          </div>
          {out ? <button className="shop-add" disabled>Out of stock</button>
            : qty ? <div className="shop-qty"><button onClick={() => onQty(s.title, qty - 1)} aria-label="Less"><F.FaMinus /></button><b>{qty}</b><button onClick={() => onQty(s.title, qty + 1)} aria-label="More"><F.FaPlus /></button></div>
              : <button className="shop-add" onClick={() => onAdd(s.title)}><F.FaCartPlus /> Add</button>}
        </div>
      })}
    </div>
    {!list.length && <p className="shop-none">No products match. <button onClick={() => { setQ(''); setCat(''); setF({ min: '', max: '', stock: false, wish: false }) }}>Clear filters</button></p>}
  </div>
}

// Cart page: change quantities, see the total, order on WhatsApp or send an order request
export function Cart({ items, cart, onQty, onOpen, waLink, brand, onOrderForm, onShop }) {
  const rows = Object.entries(cart).map(([t, qty]) => ({ s: items.find(x => x.title === t), qty })).filter(r => r.s && r.qty > 0)
  if (!rows.length) return <div className="cart-empty">
    <F.FaCartShopping />
    <h3>Your cart is empty</h3>
    <p>Add products you like and order them in one go.</p>
    <button className="cv-cta" onClick={onShop}><F.FaBagShopping /> Shop now</button>
  </div>
  const priced = rows.filter(r => priceNum(r.s.price) !== null)
  const total = priced.reduce((a, r) => a + priceNum(r.s.price) * r.qty, 0)
  const mrpTotal = priced.reduce((a, r) => a + (priceNum(r.s.mrp) || priceNum(r.s.price)) * r.qty, 0)
  const askPrice = rows.length > priced.length
  const lines = rows.map(r => `- ${r.s.title} x ${r.qty}${priceNum(r.s.price) !== null ? ` = ${rupees(priceNum(r.s.price) * r.qty)}` : ''}`)
  const summary = `${lines.join('\n')}${total ? `\nTotal: ${rupees(total)}${askPrice ? ' + items with price on request' : ''}` : ''}`
  return <>
    <div className="cart-list">
      {rows.map(({ s, qty }) => <div key={s.title} className="cart-row">
        <button className="cart-img" onClick={() => onOpen(items.indexOf(s))}>{itemImg(s) ? <img src={itemImg(s)} alt="" loading="lazy" decoding="async" /> : <Icon name={s.icon} />}</button>
        <div>
          <b>{s.title}</b>
          <span className="shop-price">{priceNum(s.price) !== null ? <b>{rupees(priceNum(s.price))}</b> : <b className="txt">{s.price || 'Ask for price'}</b>}
            {offPct(s) > 0 && <s>{rupees(priceNum(s.mrp))}</s>}</span>
          <div className="cart-acts">
            <div className="shop-qty"><button onClick={() => onQty(s.title, qty - 1)} aria-label="Less"><F.FaMinus /></button><b>{qty}</b><button onClick={() => onQty(s.title, qty + 1)} aria-label="More"><F.FaPlus /></button></div>
            <button className="cart-del" onClick={() => onQty(s.title, 0)}><F.FaTrash /> Remove</button>
          </div>
        </div>
      </div>)}
    </div>
    <div className="cart-sum">
      <h4>Price details</h4>
      <p><span>Items</span><span>{rows.reduce((a, r) => a + r.qty, 0)}</span></p>
      {mrpTotal > total && <p><span>MRP</span><span>{rupees(mrpTotal)}</span></p>}
      {mrpTotal > total && <p className="save"><span>You save</span><span>- {rupees(mrpTotal - total)}</span></p>}
      <p className="tot"><span>Total</span><span>{total ? rupees(total) : '-'}</span></p>
      {askPrice && <small>Some items have their price on request - the shop will confirm the final amount.</small>}
    </div>
    <div className="it-bar">
      {waLink && <a className="cv-cta it-go is-wa" href={waUrl(waLink, MSG.order(brand, summary))} target="_blank" rel="noopener"><F.FaWhatsapp /> Order on WhatsApp</a>}
      <button className={`cv-cta it-go ${waLink ? 'cart-alt' : ''}`} onClick={() => onOrderForm(summary)}><F.FaClipboardList /> {waLink ? 'Order form' : 'Place Order'}</button>
    </div>
  </>
}
